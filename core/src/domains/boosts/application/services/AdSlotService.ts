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
import Plan from "../../../../models/Plan";
import logger from "../../../../utils/logger";
import { DashboardFacade } from "../../../payments/application/DashboardFacade";

export { withUserPostingLock } from './PostingQuotaLock';
const DEFAULT_FREE_AD_SLOTS_FALLBACK = 5;

/**
 * Resolves the monthly free ad slot limit dynamically from the active Default Free Plan.
 * Only use the development fallback outside the production hold.
 */
export async function getMonthlyFreeAdSlotLimit(): Promise<number> {
    try {
        const defaultPlan = await Plan.findOne({ isDefault: true, active: true });
        if (defaultPlan) {
            const limit = defaultPlan.limits?.maxAds ?? defaultPlan.credits;
            if (typeof limit === 'number' && Number.isSafeInteger(limit) && limit >= 0) {
                return limit;
            }
        }
        logger.error('[CRITICAL] Active Default Free Plan missing or invalid maxAds limit.', {
            fallback: DEFAULT_FREE_AD_SLOTS_FALLBACK,
        });
    } catch (err) {
        logger.error('[CRITICAL] Failed to resolve active Default Free Plan for slot limit.', {
            error: err instanceof Error ? err.message : String(err),
            fallback: DEFAULT_FREE_AD_SLOTS_FALLBACK,
        });
    }
    if (financialWritesHeld()) {
        throw new AppError("Free allowance cannot be confirmed.", 503, "SERVICE_UNAVAILABLE");
    }
    return DEFAULT_FREE_AD_SLOTS_FALLBACK;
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
    session?: ClientSession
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

    const freeSlotLimit = await getMonthlyFreeAdSlotLimit();
    const freeUsed = requiresReset && held ? 0 : Math.max(0, Number(wallet?.monthlyFreeAdsUsed ?? 0));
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

        void DashboardFacade.invalidateCache(userId).catch(() => {});

        return { source };
    },
};
