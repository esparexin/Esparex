import { requireFinancialWrites } from '../../../config/financialAvailability';
import { BusinessErrorCode, PLATFORM_QUOTAS } from '@esparex/contracts';
import type { ClientSession } from 'mongoose';
import { requireObjectId } from '../../../utils/idUtils';
import Entitlement, { type IEntitlement } from '../../../models/Entitlement';
import { configuredLimit, getActiveFreeDefaultPlan } from '../../payments/application/planQueryHelpers';
import UserWallet from '../../../models/UserWallet';
import { getUserConnection } from '../../../config/db';
import { AppError } from '../../../shared-kernel/errors/AppError';

/** Wallet credit pools (projection fields). */
export type WalletCreditField = 'adCredits' | 'boostCredits' | 'spotlightCredits' | 'smartAlertSlots';

const monthlyTypes = {
    monthlyFreeAdsUsed: 'AD_POSTING',
    monthlyFreeAlertsUsed: 'SMART_ALERT_SLOT',
} as const;
export type WalletMonthlyUsageField = keyof typeof monthlyTypes;
type FreePlan = Awaited<ReturnType<typeof getActiveFreeDefaultPlan>>;

export function getMonthlyCycleStart(now?: Date): Date {
    const d = now ?? new Date();
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 0, 0, 0, 0));
}

/**
 * Runs `operation` inside a transaction, reusing `existingSession` when provided
 * or opening a new session otherwise. Every wallet write goes through a session.
 */
export async function withWalletTransaction<T>(
    existingSession: ClientSession | undefined,
    operation: (session: ClientSession | undefined) => Promise<T>
): Promise<T> {
    if (existingSession) {
        return operation(existingSession);
    }

    let session: ClientSession | undefined;
    try {
        const s = await getUserConnection().startSession();
        s.startTransaction();
        session = s;
    } catch {
        session = undefined;
    }

    if (!session) {
        throw new AppError('Failed to initialize database transaction session for wallet operation', 500, 'TRANSACTION_INIT_FAILED');
    }

    try {
        const result = await operation(session);
        await session.commitTransaction();
        return result;
    } catch (error) {
        try {
            await session.abortTransaction();
        } catch {
            // ignore abort failure
        }
        throw error;
    } finally {
        try {
            void session.endSession();
        } catch {
            // ignore endSession failure
        }
    }
}

// Only registration writes initial usage. Existing accounts must be handed off
// under a write fence with verified counters. Missing history is never zero.
function monthlySnapshot(field: WalletMonthlyUsageField, plan: FreePlan, startsAt: Date, consumed: number) {
    const quantity = configuredLimit(plan, field === 'monthlyFreeAdsUsed' ? 'maxAds' : 'smartAlerts');
    const remaining = Math.max(0, quantity - consumed);
    return { sourceId: plan._id, startsAt, quantity, consumed, remaining, status: remaining ? 'ACTIVE' : 'EXHAUSTED' } as const;
}

const fields = Object.keys(monthlyTypes) as WalletMonthlyUsageField[];
export function monthlyUsageRows(userId: string, plan: FreePlan, now: Date, usage: Record<WalletMonthlyUsageField, number>) {
    return fields.map(field => {
        const consumed = usage[field];
        if (!Number.isSafeInteger(consumed) || consumed < 0) throw new AppError('Invalid monthly usage.', 503);
        return {
            userId, sourceType: 'FREE_ALLOWANCE' as const, type: monthlyTypes[field],
            ...monthlySnapshot(field, plan, getMonthlyCycleStart(now), consumed),
        };
    });
}

export async function provisionMonthlyUsage(userId: string, plan: FreePlan, now: Date, session?: ClientSession) {
    if (!session?.inTransaction()) throw new AppError('Registration transaction required.', 503);
    const rows = monthlyUsageRows(userId, plan, now, { monthlyFreeAdsUsed: 0, monthlyFreeAlertsUsed: 0 });
    await Entitlement.create(rows, { session, ordered: true });
}

export async function readMonthlyUsage(userId: string, field: WalletMonthlyUsageField, session?: ClientSession, now = new Date()) {
    const filter = { userId, sourceType: 'FREE_ALLOWANCE', type: monthlyTypes[field] } as const;
    const rows = await Entitlement.find(filter).limit(2).session(session ?? null).lean();
    const [row] = rows;
    const usage = rows.length === 1 && row && verifiedUsage(row, now);
    if (!usage) throw new AppError('Monthly usage unavailable.', 503, 'SERVICE_UNAVAILABLE');
    return { ...usage, observed: { ...filter, ...usage.observed } };
}

function verifiedUsage(row: Pick<IEntitlement, '_id' | 'startsAt' | 'expiresAt' | 'status' |
    'sourceId' | 'consumed' | 'remaining' | 'quantity'>, now: Date) {
    const cycle = getMonthlyCycleStart(now);
    if (!row.sourceId || row.expiresAt !== null ||
        row.status !== (row.remaining > 0 ? 'ACTIVE' : 'EXHAUSTED') ||
        !(row.startsAt instanceof Date) || row.startsAt.getTime() !== getMonthlyCycleStart(row.startsAt).getTime() ||
        row.startsAt > cycle || !Number.isSafeInteger(row.consumed) || row.consumed < 0 ||
        !Number.isSafeInteger(row.quantity) || row.quantity < 0 ||
        row.remaining !== Math.max(0, row.quantity - row.consumed)) {
        return undefined;
    }
    return {
        used: row.startsAt < cycle ? 0 : row.consumed,
        cycle,
        observed: { _id: row._id, startsAt: row.startsAt, consumed: row.consumed, status: row.status },
    };
}

export async function incrementMonthlyUsage(params: {
    userId: string; field: WalletMonthlyUsageField; plan: FreePlan; session?: ClientSession;
}) {
    const { userId, field, plan, session } = params;
    return withWalletTransaction(session, async activeSession => {
        const { used, cycle, observed } = await readMonthlyUsage(userId, field, activeSession);
        const next = monthlySnapshot(field, plan, cycle, used + 1);
        if (used < next.quantity) {
            const result = await Entitlement.updateOne(observed, { $set: next }, { upsert: false, session: activeSession });
            if (result.modifiedCount === 1) return;
        }
        throw new AppError('Free allowance changed. Refresh and try again.', 409, BusinessErrorCode.QUOTA_EXHAUSTED);
    });
}

// Scheduled and per-account renewal target existing
// monthly rows only. The cycle predicate protects a concurrent first debit.
async function renewMonthlyUsage(now: Date, userId?: string, session?: ClientSession) {
    const cycleStart = getMonthlyCycleStart(now);
    const plan = await getActiveFreeDefaultPlan();
    let modifiedCount = 0;
    for (const field of fields) {
        const match = { ...(userId && { userId: requireObjectId(userId) }),
            type: monthlyTypes[field], sourceType: 'FREE_ALLOWANCE' as const };
        const query = Entitlement.aggregate<{ row: IEntitlement }>([
            { $match: match },
            { $group: { _id: '$userId', count: { $sum: 1 }, row: { $first: '$$ROOT' } } },
            { $match: { count: 1, 'row.startsAt': { $lt: cycleStart } } },
        ]);
        if (session) query.session(session);
        const snapshot = monthlySnapshot(field, plan, cycleStart, 0);
        for await (const { row } of query.cursor()) {
            const usage = verifiedUsage(row, now);
            if (!usage || row.startsAt >= cycleStart) continue;
            const result = await Entitlement.updateOne(
                { ...match, ...usage.observed }, { $set: snapshot }, { session, upsert: false },
            );
            modifiedCount += result.modifiedCount;
        }
    }
    return { cycleStart, modifiedCount };
}

export async function resetMonthlyCycleForUser(params: { userId: string; session?: ClientSession; now?: Date }) {
    if (!params.userId) throw new AppError('Missing account.', 400);
    await renewMonthlyUsage(params.now ?? new Date(), params.userId, params.session);
}

export function resetMonthlyCycleBulk({ now = new Date() }: { now?: Date } = {}) {
    return renewMonthlyUsage(now);
}

export async function readUniqueWallet(userId: string, session?: ClientSession) {
    const rows = await UserWallet.find({ userId }).limit(2).session(session ?? null);
    if (rows.length !== 1) throw new AppError('Wallet unavailable.', 503, 'SERVICE_UNAVAILABLE');
    return rows[0];
}

const WALLET_BOOTSTRAP_DEFAULTS = {
    adCredits: 0,
    boostCredits: 0,
    spotlightCredits: 0,
    smartAlertSlots: PLATFORM_QUOTAS.FREE_SMART_ALERT_LIMIT, // preserve the stored offset, not a grant
};

/** Explicit financial initialization only. Never called on login or reads. */
export async function bootstrapWallet(params: {
    userId: string;
    session?: ClientSession;
    now?: Date;
}) {
    requireFinancialWrites();
    const { userId, session } = params;
    return withWalletTransaction(session, async (activeSession) => {
        return UserWallet.findOneAndUpdate(
            { userId },
            { $setOnInsert: { ...WALLET_BOOTSTRAP_DEFAULTS } },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, ...(activeSession ? { session: activeSession } : {}) }
        );
    });
}

/**
 * Generic wallet credit adjustment ($inc). Replaces the ad-hoc `$inc` writes in
 * boosts' `AdSlotService` (addAdCredits/consumeSlot) and the projection writes in
 * payments' `WalletService` credit/debit. Always runs inside a transaction.
 */
export async function adjustWalletCredits(params: {
    userId: string;
    delta: Partial<Record<WalletCreditField, number>>;
    session?: ClientSession;
    upsert?: boolean;
}) {
    requireFinancialWrites();
    const { userId, delta, session, upsert = false } = params;
    return withWalletTransaction(session, async (activeSession) => {
        return UserWallet.findOneAndUpdate(
            { userId },
            { $inc: delta },
            { returnDocument: 'after', upsert, ...(activeSession ? { session: activeSession } : {}) }
        );
    });
}
