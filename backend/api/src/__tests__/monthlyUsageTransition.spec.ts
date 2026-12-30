import { Types } from 'mongoose';
const { inspectMonthlyUsage, prepareTransition, reviewTransaction } = require('../../scripts/20261229-monthly-usage');

function snapshot() {
    const user = { _id: new Types.ObjectId(), role: 'business', status: 'live', isDeleted: false };
    const plan = { _id: new Types.ObjectId(), active: true, isDefault: true, type: 'FREE_DEFAULT',
        isSystemPlan: true, limits: { maxAds: 7, smartAlerts: 0 } };
    const now = new Date('2026-12-22T00:00:00Z');
    const lastMonthlyReset = new Date('2026-12-01T00:00:00Z');
    const wallet = { _id: new Types.ObjectId(), userId: user._id, lastMonthlyReset,
        monthlyFreeAdsUsed: 3, monthlyFreeAlertsUsed: 1 };
    const proof = { version: '20261229', limits: { ...plan.limits }, userId: user._id, planId: plan._id, walletId: wallet._id,
        cycle: lastMonthlyReset.toISOString(), monthlyFreeAdsUsed: 3, monthlyFreeAlertsUsed: 1,
        adEvidence: 'ledger', alertEvidence: 'history', backup: 'snapshot', fence: 'maintenance' };
    return { user, plan, wallets: [wallet], now, proof, debits: 3, existing: [] };
}

it('preserves usage above a lowered limit and ignores purchased grants', () => {
    const input = snapshot();
    const paid = { type: 'AD_POSTING', sourceType: 'PURCHASED_PACK', remaining: 9 };
    const { rows } = prepareTransition({ ...input, existing: [paid] });
    expect(rows).toEqual([
        expect.objectContaining({ type: 'AD_POSTING', consumed: 3, remaining: 4 }),
        expect.objectContaining({ type: 'SMART_ALERT_SLOT', consumed: 1, remaining: 0, status: 'EXHAUSTED' }),
    ]);
    expect(paid.remaining).toBe(9);
    expect(prepareTransition(input).rows).toEqual(rows);
    expect(prepareTransition({ ...input, existing: [...rows, paid] }).action).toBe('unchanged');
    for (const existing of [[rows[0]], [...rows, rows[1]], [{ ...rows[0], consumed: 4 }, rows[1]]]) {
        expect(() => prepareTransition({ ...input, existing })).toThrow('reconciliation');
    }
});

it('refuses ambiguous owners, missing evidence, cycle drift and malformed counters', () => {
    const input = snapshot();
    const { wallets, proof, plan } = input;
    for (const changes of [{ debits: 2 }, { wallets: [] }, { wallets: [...wallets, ...wallets] },
        { now: new Date('2027-01-01Z') }, { proof: { ...proof, fence: '' } },
        { proof: { ...proof, alertEvidence: undefined } }, { plan: { ...plan, limits: { maxAds: 1 } } },
        { wallets: [{ ...wallets[0], monthlyFreeAdsUsed: 4 }] }]) {
        expect(() => prepareTransition({ ...input, ...changes })).toThrow();
    }
    for (const monthlyFreeAdsUsed of [null, undefined, -1, 0.1, '0']) {
        expect(() => prepareTransition({ ...input, wallets: [{ ...wallets[0], monthlyFreeAdsUsed }],
            proof: { ...proof, monthlyFreeAdsUsed } })).toThrow();
    }
});

it('requires a snapshot even for the aggregate report', async () => {
    await expect(inspectMonthlyUsage({}, {})).rejects.toThrow('Snapshot required');
});

it('requires unchanged complete receipts for rollback review', () => {
    const input = snapshot();
    const { rows } = prepareTransition(input);
    const receipt = rows.map((row: object) => ({ ...row, createdAt: input.now, updatedAt: input.now }));
    expect(prepareTransition({ ...input, receipt, existing: receipt }).action).toBe('rollback-review');
    const existing = [{ ...receipt[0], updatedAt: new Date(input.now.getTime() + 1) }, receipt[1]];
    expect(() => prepareTransition({ ...input, existing, receipt })).toThrow('Unsafe rollback');
    expect(() => prepareTransition({ ...input, receipt })).toThrow('reconciliation');
});

it('blocks nontransactional reads, weak isolation and mismatched binding', async () => {
    const { proof } = snapshot();
    const db = { databaseName: 'isolated' };
    const session = { inTransaction: () => true, transaction: { options: { readConcern: { level: 'snapshot' } } } };
    await expect(reviewTransaction(db, session, proof)).rejects.toThrow('Bound snapshot');
    const bound = { ...proof, database: db.databaseName };
    await expect(reviewTransaction(db, { inTransaction: () => false }, bound)).rejects.toThrow('Bound snapshot');
    session.transaction.options.readConcern.level = 'local';
    await expect(reviewTransaction(db, session, bound)).rejects.toThrow('Bound snapshot');
});

it('holds locked and ineligible owners even with consistent counters', () => {
    const input = snapshot();
    for (const flags of [{ lockUntil: new Date('2027-01-01Z') }, { status: 'suspended' },
        { role: 'admin' }, { isDeleted: true }]) {
        expect(() => prepareTransition({ ...input, user: { ...input.user, ...flags } })).toThrow('Unverified');
    }
});
