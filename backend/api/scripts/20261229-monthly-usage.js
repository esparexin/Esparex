'use strict';

// Read-only review. Caller attests the cluster and supplies a single snapshot session.
// Do not register in migrate-mongo: rollout requires a separate writer fence and approval.
function checkSource(wallet, cycle, at, debits) {
    const reset = wallet.lastMonthlyReset;
    if (reset === undefined) return 'absentReset';
    if (reset === null) return 'nullReset';
    if (!(reset instanceof Date) || !(reset >= cycle && reset <= at)) return 'cycleUnverified';
    if (![wallet.monthlyFreeAdsUsed, wallet.monthlyFreeAlertsUsed].every(n => Number.isSafeInteger(n) && n >= 0)) {
        return 'invalidCounters';
    }
    if (debits !== wallet.monthlyFreeAdsUsed) return 'adLedgerMismatch';
    return undefined;
}

async function inspectMonthlyUsage(db, session, expectedPlanId) {
    if (!session.snapshotEnabled) throw new Error('Snapshot required');
    const options = { session, maxTimeMS: 30000 };
    const plans = await db.collection('plans').aggregate([
        { $match: { active: true, isDefault: true } }, { $limit: 2 },
        { $project: { type: 1, isSystemPlan: 1, limits: 1, at: '$$NOW',
            cycle: { $dateTrunc: { date: '$$NOW', unit: 'month', timezone: 'UTC' } } } },
    ], options).toArray();
    const [plan] = plans;
    if (plans.length !== 1 || String(plan._id) !== expectedPlanId || plan.type !== 'FREE_DEFAULT' || plan.isSystemPlan !== true) {
        throw new Error('Unconfirmed default plan');
    }
    const counts = {};
    const count = (key, n = 1) => {
        counts[key] = (counts[key] ?? 0) + n;
    };
    const owners = new Map();
    const read = (collection, projection) => db.collection(collection).find({}, { ...options, projection });
    for await (const user of read('users', { role: 1, status: 1, isDeleted: 1, lastLoginAt: 1 })) {
        owners.set(String(user._id), { user, wallets: [], events: new Set(), debits: 0, monthly: 0 });
    }
    for (const [name, projection] of Object.entries({
        userwallets: { lastMonthlyReset: 1, monthlyFreeAdsUsed: 1, monthlyFreeAlertsUsed: 1 },
        transactions: { status: 1, applied: 1, paymentGateway: 1, gatewayOrderId: 1, gatewayPaymentId: 1, amount: 1 },
        credittransactions: { creditPool: 1, type: 1, amount: 1, createdAt: 1 },
        entitlements: { sourceType: 1, type: 1 },
        ads: { sellerId: 1 }, services: { sellerId: 1 }, smartalerts: {}, userplans: {},
    })) {
        for await (const row of read(name, { ...projection, userId: 1 })) {
            const owner = owners.get(String(projection.sellerId ? row.sellerId : row.userId));
            if (!owner) {
                count('unmatched_' + name);
                continue;
            }
            if (name === 'userwallets') {
                owner.wallets.push(row);
                continue;
            }
            owner.events.add(name);
            if (name === 'entitlements' && row.sourceType === 'FREE_ALLOWANCE' &&
                ['AD_POSTING', 'SMART_ALERT_SLOT'].includes(row.type)) owner.monthly++;
            if (name === 'transactions' && row.status === 'SUCCESS' && row.applied === true) {
                let kind = 'unconfirmed';
                if (row.paymentGateway === 'mock') kind = 'mock';
                else if (row.paymentGateway === 'razorpay' && row.gatewayOrderId && row.gatewayPaymentId &&
                    row.amount > 0) kind = 'gatewayCandidate';
                count(kind + 'Transactions');
                owner.events.add(kind);
            }
            if (name === 'credittransactions' && row.creditPool === 'MONTHLY_FREE') {
                if (row.type === 'DEBIT' && row.amount === 1 && row.createdAt instanceof Date && row.createdAt <= plan.at) {
                    if (row.createdAt >= plan.cycle) owner.debits++;
                } else owner.debits = NaN;
            }
        }
    }
    for (const { user, wallets, events, monthly, debits } of owners.values()) {
        const group = wallets.length > 1 ? 'multiple' : wallets.length ? 'single' : 'missing';
        count(group);
        if (monthly) count('existingUsageReview');
        for (const event of events) count(group + '_' + event);
        if (user.isDeleted === true || user.status === 'deleted') count(group + '_deleted');
        else if (!events.size && (user.lastLoginAt === null || user.lastLoginAt === undefined)) {
            count(group + '_noObservedActivity');
        }
        if (events.has('mock') && events.has('gatewayCandidate')) count('mixedGatewayOwners');
        if (group === 'missing' && user.role === 'admin') count('missingAdmin');
        if (group === 'multiple') {
            count('multipleDocuments', wallets.length);
            if (user.status === 'suspended') count('multipleSuspended');
        }
        if (group !== 'single' || monthly) continue;
        count(checkSource(wallets[0], plan.cycle, plan.at, debits) ?? 'adLedgerAlignedNeedsAlertProof');
    }
    return { cycle: plan.cycle, users: owners.size, counts };
}

// Only prepare insert candidates. No write entry point, automatic rollback or wallet mutations.
// Obtain independent counter evidence and a verified backup under a writer fence before review.
function prepareTransition({ plan, user, wallets, existing, proof, now, debits, receipt }) {
    const { getMonthlyCycleStart, monthlyUsageRows } = require('@esparex/core/domains/entitlements');
    const { ObjectId } = require('mongoose').mongo;
    const { createHash } = require('node:crypto');
    const { isDeepStrictEqual } = require('node:util');
    if (!(now instanceof Date) || !Number.isFinite(now.getTime())) throw new Error('Invalid snapshot time');
    const start = getMonthlyCycleStart(now);
    const [wallet] = wallets;
    if (wallets.length !== 1 || !wallet || !user._id.equals(wallet.userId) ||
        (user.lockUntil != null && (!(user.lockUntil instanceof Date) || user.lockUntil > now)) ||
        !['user', 'business'].includes(user.role) || user.status !== 'live' || user.isDeleted !== false ||
        plan.type !== 'FREE_DEFAULT' || plan.active !== true || plan.isDefault !== true || plan.isSystemPlan !== true ||
        !proof || proof.version !== '20261229' || !user._id.equals(proof.userId) ||
        !wallet._id.equals(proof.walletId) || !plan._id.equals(proof.planId) ||
        proof.cycle !== start.toISOString() || checkSource(wallet, start, now, debits) ||
        !isDeepStrictEqual(plan.limits, proof.limits) ||
        wallet.monthlyFreeAdsUsed !== proof.monthlyFreeAdsUsed ||
        wallet.monthlyFreeAlertsUsed !== proof.monthlyFreeAlertsUsed ||
        ![proof.adEvidence, proof.alertEvidence, proof.backup, proof.fence].every(v => typeof v === 'string' && v.trim())) {
        throw new Error('Unverified handoff');
    }
    const rows = monthlyUsageRows(String(user._id), plan, now, proof).map(row => ({
        ...row, userId: user._id, expiresAt: null,
        // Stable across retries and cycles. MongoDB's existing _id constraint serializes competing inserts.
        _id: new ObjectId(createHash('sha256').update('20261229:' + user._id + ':' + row.type).digest().subarray(0, 12)),
    }));
    const current = existing.filter(row => row.sourceType === 'FREE_ALLOWANCE' &&
        rows.some(target => target.type === row.type));
    if (!current.length && receipt === undefined) return { action: 'prepare', rows };
    if (current.length !== rows.length || !rows.every(target => current.some(row =>
        Object.keys(target).every(key => isDeepStrictEqual(target[key], row[key]))))) {
        throw new Error('Existing usage requires reconciliation');
    }
    // Recovery review needs an exact, post-commit BSON receipt including timestamps.
    // Any drift, including a debit followed by a refund, requires forward reconciliation.
    if (receipt !== undefined) {
        if (!Array.isArray(receipt) || receipt.length !== rows.length ||
            !current.every(row => row.createdAt instanceof Date && row.updatedAt instanceof Date &&
                receipt.some(saved => isDeepStrictEqual(saved, row)))) throw new Error('Unsafe rollback');
        return { action: 'rollback-review', rows: [] };
    }
    return { action: 'unchanged', rows: [] };
}

// Read-only preparation inside the caller's fenced snapshot transaction. No CLI or auto-run.
// A deployment operator must attest the binding, backup and writer fence out of band.
async function reviewTransaction(db, session, proof, receipt) {
    const { ObjectId, BSON } = require('mongoose').mongo;
    const { createHash } = require('node:crypto');
    if (!session.inTransaction() || session.transaction.options.readConcern?.level !== 'snapshot' ||
        !(proof?.userId instanceof ObjectId) || proof.database !== db.databaseName) {
        throw new Error('Bound snapshot transaction required');
    }
    const options = { session, maxTimeMS: 10000 };
    const [plan, extra] = await db.collection('plans').aggregate([
        { $match: { active: true, isDefault: true } }, { $limit: 2 },
        { $project: { active: 1, isDefault: 1, isSystemPlan: 1, type: 1, limits: 1, now: '$$NOW' } },
    ], options).toArray();
    if (!plan || extra) throw new Error('Ambiguous default plan');
    const user = await db.collection('users').findOne({ _id: proof.userId }, {
        ...options, projection: { status: 1, role: 1, isDeleted: 1, lockUntil: 1, userType: 1 },
    });
    if (!user || user.userType === 'admin') throw new Error('Ineligible account');
    const owner = { userId: { $in: [user._id, String(user._id)] } };
    const wallets = await db.collection('userwallets').find(owner, options).limit(2).toArray();
    const existing = await db.collection('entitlements').find({
        ...owner, sourceType: 'FREE_ALLOWANCE', type: { $in: ['AD_POSTING', 'SMART_ALERT_SLOT'] },
    }, options).sort({ _id: 1 }).limit(3).toArray();
    const cycle = new Date(proof.cycle);
    let debits = 0;
    for await (const event of db.collection('credittransactions').find({
        ...owner, creditPool: 'MONTHLY_FREE',
    }, { ...options, projection: { createdAt: 1, type: 1, amount: 1 } })) {
        if (!(event.createdAt instanceof Date) || event.createdAt > plan.now ||
            event.type !== 'DEBIT' || event.amount !== 1) throw new Error('Ambiguous ledger');
        if (event.createdAt >= cycle) debits++;
    }
    const result = prepareTransition({ user, plan, now: plan.now, wallets, existing, proof, receipt, debits });
    const evidence = createHash('sha256').update(BSON.serialize({ proof, existing, result })).digest('hex');
    return { ...result, evidence };
}

module.exports = { inspectMonthlyUsage, prepareTransition, reviewTransaction };

// Aggregate audit only. No ambient application URI or default database selection.
async function auditSnapshot() {
    const { MongoClient } = require('mongoose').mongo;
    const options = require('../../../core/src/config/db/driver-options.json');
    const { MONTHLY_AUDIT_READ_URI: uri, MONTHLY_AUDIT_DATABASE: database, MONTHLY_AUDIT_PLAN: plan } = process.env;
    if (!uri || !database || !plan || process.argv.length !== 2) throw new Error('Missing audit binding');
    const client = new MongoClient(uri, { ...options, serverSelectionTimeoutMS: 10000 });
    try {
        const db = client.db();
        if (db.databaseName !== database) throw new Error('Unexpected database');
        const report = await client.withSession({ snapshot: true }, session => inspectMonthlyUsage(db, session, plan));
        console.info(JSON.stringify(report));
    } finally {
        await client.close();
    }
}

if (require.main === module) {
    auditSnapshot().catch(() => {
        console.error('Monthly usage audit unavailable. Verify read access, database and default plan.');
        process.exitCode = 1;
    });
}
