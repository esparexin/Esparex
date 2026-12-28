import { financialWritesHeld, requireFinancialWrites } from '../../../../config/financialAvailability';
import { parseHexObjectId, requireObjectId } from '../../../../utils/idUtils';
import type { ClientSession } from 'mongoose';
/**
 * ESPAREX — AdSlotService.ts
 * Manage monthly free ad slots, paid ad credits, and posting balances.
 * Read-optimized: getAdPostingBalance executes fast read before triggering wallet sync.
 */
import UserWallet from "../../../../models/UserWallet";
import Entitlement from "../../../../models/Entitlement";
import CreditTransaction from "../../../../models/CreditTransaction";
import { AppError } from "../../../../shared-kernel/errors/AppError";
import { BusinessErrorCode } from "@esparex/contracts";
import { getMonthlyCycleStart as canonicalGetMonthlyCycleStart, readUniqueWallet, resetMonthlyCycleForUser, adjustWalletCredits, incrementMonthlyUsage } from "../../../entitlements/application/EntitlementWalletWriter";
import { getActiveFreeDefaultPlan } from "../../../payments/application/planQueryHelpers";
import logger from "../../../../utils/logger";
import { invalidatePlansWallet } from "../../../../utils/redisCache/invalidation";

export { withUserPostingLock } from './PostingQuotaLock';
type FreePlanRead = ReturnType<typeof getActiveFreeDefaultPlan>;
export async function getMonthlyFreeAdSlotLimit(source?: FreePlanRead): Promise<number> {
    try {
        const plan = await (source ?? getActiveFreeDefaultPlan());
        const limit = plan.limits?.maxAds ?? plan.credits;
        if (typeof limit === 'number' && Number.isSafeInteger(limit) && limit >= 0) return limit;
    } catch {
        logger.error('Default plan read failed');
    }
    throw new AppError("Free allowance cannot be confirmed.", 503, "SERVICE_UNAVAILABLE");
}

export function nextMonthlyResetDate(): string {
    const start = canonicalGetMonthlyCycleStart();
    start.setUTCMonth(start.getUTCMonth() + 1);
    return start.toISOString();
}

export type AdPostingSlotSource =
    | 'free_slot'
    | 'ad_credit'
    | 'active_slot_limit'
    | 'idempotency_hit';

export interface AdPostingBalance {
    freeLimit: number;
    freeUsed: number;
    freeRemaining: number;
    paidCredits: number;
    totalRemaining: number;
}

/**
 * Returns the start of the current monthly cycle in UTC.
 *
 * @deprecated P0-6 consolidation (DECISION-GATE §1/§3): canonical owner is
 * entitlements (`EntitlementWalletWriter.getMonthlyCycleStart`). Re-exported here
 * only for existing callers. Do not import from here in new code.
 */
export function getMonthlyCycleStart(now?: Date): Date {
    return canonicalGetMonthlyCycleStart(now);
}

/**
 * Ensures wallet exists and monthly free ad count resets at cycle start.
 *
 * @deprecated P0-6 consolidation (DECISION-GATE §1/§3): canonical owner is
 * entitlements (`EntitlementWalletWriter.resetMonthlyCycleForUser`), which resets
 * the full schema-derived monthly field set. Delegating wrapper — do not import
 * from here in new code.
 */
export async function syncWalletCycle(
    userId: string,
    session?: ClientSession
): Promise<void> {
    return resetMonthlyCycleForUser({ userId, session });
}

/**
 * Read-optimized balance lookup (fast read first, writes only on cycle reset).
 */
export async function getAdPostingBalance(
    userId: string,
    session?: ClientSession,
    source?: FreePlanRead
): Promise<AdPostingBalance> {
    const cycleStart = canonicalGetMonthlyCycleStart();
    const held = financialWritesHeld();
    let wallet = held ? (await readUniqueWallet(userId, session)).toObject()
        : await UserWallet.findOne({ userId }).session(session ?? null).lean();
    const lastMonthlyReset = wallet?.lastMonthlyReset ? new Date(wallet.lastMonthlyReset) : null;
    const requiresReset = !wallet || !lastMonthlyReset || lastMonthlyReset.getTime() < cycleStart.getTime();

    if (requiresReset && !held) {
        await resetMonthlyCycleForUser({ userId, session });
        let refreshedQuery = UserWallet.findOne({ userId });
        if (session) refreshedQuery = refreshedQuery.session(session);
        wallet = await refreshedQuery.lean();
    }

    if (!wallet) throw new AppError("Wallet unavailable.", 503, "SERVICE_UNAVAILABLE");
    return projectBalance(wallet, requiresReset && held, source);
}

/** A dashboard read must never initialize a wallet or persist a reset. */
export async function readPostingSnapshot(userId: string) {
    const [document, freePlan] = await Promise.all([readUniqueWallet(userId), getActiveFreeDefaultPlan()]);
    const wallet = document.toObject();
    const balance = await projectBalance(wallet, Boolean(wallet.lastMonthlyReset && wallet.lastMonthlyReset < canonicalGetMonthlyCycleStart()), Promise.resolve(freePlan));
    return { wallet, balance, freePlan };
}

async function projectBalance(wallet: { monthlyFreeAdsUsed?: number; adCredits?: number }, stale: boolean, source?: FreePlanRead) {
    const held = financialWritesHeld();
    const freeSlotLimit = await getMonthlyFreeAdSlotLimit(source);
    const freeUsed = stale ? 0 : Math.max(0, Number(wallet?.monthlyFreeAdsUsed ?? 0));
    const freeRemaining = Math.max(0, freeSlotLimit - freeUsed);
    const paidCredits = Math.max(0, Number(wallet?.adCredits ?? 0));

    return {
        freeLimit: freeSlotLimit,
        freeUsed,
        freeRemaining,
        paidCredits,
        totalRemaining: freeRemaining + (held ? 0 : paidCredits),
    };
}

/**
 * Add paid credits to the user's wallet.
 */
export async function addAdCredits(
    userId: string,
    credits: number,
    session?: ClientSession
): Promise<void> {
    if (credits <= 0) return;
    await resetMonthlyCycleForUser({ userId, session });
    // P0-6: wallet write via the entitlements-owned API.
    await adjustWalletCredits({ userId, delta: { adCredits: credits }, session });
}

/**
 * Legacy standalone helper. Delegates directly to AdSlotService.consumeSlot for SSOT compliance.
 */
export async function consumeAdSlot(
    userId: string,
    session?: ClientSession
): Promise<void> {
    await AdSlotService.consumeSlot(userId, session);
}

/**
 * Returns true if the user has available ad slots remaining.
 */
export async function canPostAd(
    userId: string,
    session?: ClientSession
): Promise<boolean> {
    const balance = await getAdPostingBalance(userId, session);
    return balance.totalRemaining > 0;
}

/**
 * Single Source of Truth for ad slot consumption and transaction audit logging.
 */
export const AdSlotService = {
    async consumeSlot(
        userId: string,
        session?: ClientSession,
        adId?: string
    ): Promise<{ source: AdPostingSlotSource }> {
        await resetMonthlyCycleForUser({ userId, session });
        const balance = await getAdPostingBalance(userId, session);
        if (!balance.freeRemaining) requireFinancialWrites();
        if (balance.totalRemaining <= 0) {
            throw new AppError(
                "No ad posting slots available this month. Buy Ad Pack credits or wait for monthly reset.",
                403,
                BusinessErrorCode.QUOTA_EXHAUSTED
            );
        }

        const isFreeSlot = balance.freeRemaining > 0;
        const source: AdPostingSlotSource = isFreeSlot ? "free_slot" : "ad_credit";

        if (isFreeSlot) {
            // P0-6: wallet write via the entitlements-owned API.
            await incrementMonthlyUsage({ userId, field: 'monthlyFreeAdsUsed', limit: balance.freeLimit, session });
        } else {
            // P0-6: wallet write via the entitlements-owned API.
            await adjustWalletCredits({ userId, delta: { adCredits: -1 }, session });
            await Entitlement.findOneAndUpdate(
                {
                    userId: requireObjectId(userId),
                    type: 'AD_POSTING',
                    status: 'ACTIVE',
                    remaining: { $gt: 0 }
                },
                [
                    {
                        $set: {
                            consumed: { $add: ['$consumed', 1] },
                            remaining: { $subtract: ['$remaining', 1] },
                            status: {
                                $cond: {
                                    if: { $lte: [{ $subtract: ['$remaining', 1] }, 0] },
                                    then: 'EXHAUSTED',
                                    else: '$status'
                                }
                            },
                            updatedAt: new Date()
                        }
                    }
                ],
                { sort: { createdAt: 1 }, session }
            );
        }

        // Audit Trail: Log immutable credit transaction record
        await CreditTransaction.create(
            [
                {
                    userId: requireObjectId(userId),
                    listingId: parseHexObjectId(adId) ?? undefined,
                    creditPool: isFreeSlot ? 'MONTHLY_FREE' : 'PURCHASED',
                    amount: 1,
                    type: 'DEBIT',
                    reason: 'Ad slot consumption',
                },
            ],
            { session }
        );

        void invalidatePlansWallet(userId);

        return { source };
    },
};
