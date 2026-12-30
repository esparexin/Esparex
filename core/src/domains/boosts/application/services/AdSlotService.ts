import { financialWritesHeld, requireFinancialWrites } from '../../../../config/financialAvailability';
import { parseHexObjectId, requireObjectId } from '../../../../utils/idUtils';
import type { ClientSession } from 'mongoose';
/**
 * ESPAREX — AdSlotService.ts
 * Manage monthly free ad slots, paid ad credits, and posting balances.
 * Monthly usage is read independently from paid packs.
 */
import { FEFOEntitlementConsumptionEngine, purchasedRights } from '../../../entitlements/application/FEFOEntitlementConsumptionEngine';
import Entitlement from "../../../../models/Entitlement";
import CreditTransaction from "../../../../models/CreditTransaction";
import { AppError } from "../../../../shared-kernel/errors/AppError";
import { BusinessErrorCode } from "@esparex/contracts";
import { getMonthlyCycleStart as canonicalGetMonthlyCycleStart, readMonthlyUsage, resetMonthlyCycleForUser, adjustWalletCredits, withWalletTransaction, incrementMonthlyUsage } from "../../../entitlements/application/EntitlementWalletWriter";
import { configuredLimit, getActiveFreeDefaultPlan } from "../../../payments/application/planQueryHelpers";
import logger from "../../../../utils/logger";
import { invalidatePlansWallet } from "../../../../utils/redisCache/invalidation";

export { withUserPostingLock } from './PostingQuotaLock';
type FreePlanRead = ReturnType<typeof getActiveFreeDefaultPlan>;
export async function getMonthlyFreeAdSlotLimit(source?: FreePlanRead): Promise<number> {
    try {
        const plan = await (source ?? getActiveFreeDefaultPlan());
        return configuredLimit(plan, 'maxAds');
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

/** Compatibility entry point for explicit UTC renewal. */
export async function syncWalletCycle(
    userId: string,
    session?: ClientSession
): Promise<void> {
    return resetMonthlyCycleForUser({ userId, session });
}

export async function getAdPostingBalance(
    userId: string, session?: ClientSession, source?: FreePlanRead,
): Promise<AdPostingBalance> {
    const freeLimit = await getMonthlyFreeAdSlotLimit(source);
    const { used: freeUsed } = await readMonthlyUsage(userId, 'monthlyFreeAdsUsed', session);
    const freeRemaining = Math.max(0, freeLimit - freeUsed);
    const packs = await Entitlement.find({ userId, type: 'AD_POSTING', ...purchasedRights() })
        .session(session ?? null).lean();
    const paidCredits = packs.reduce((sum, pack) => sum + pack.remaining, 0);
    return { freeLimit, freeUsed, freeRemaining, paidCredits,
        totalRemaining: freeRemaining + (financialWritesHeld() ? 0 : paidCredits) };
}

export async function readPostingSnapshot(userId: string) {
    const freePlan = await getActiveFreeDefaultPlan();
    const [balance, alerts] = await Promise.all([
        getAdPostingBalance(userId, undefined, Promise.resolve(freePlan)),
        readMonthlyUsage(userId, 'monthlyFreeAlertsUsed'),
    ]);
    return { balance, monthlyFreeAlertsUsed: alerts.used, freePlan };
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
        const plan = getActiveFreeDefaultPlan();
        const balance = await getAdPostingBalance(userId, session, plan);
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

        await withWalletTransaction(session, async activeSession => {
            if (isFreeSlot) {
                await incrementMonthlyUsage({
                    userId, field: 'monthlyFreeAdsUsed', plan: await plan, session: activeSession,
                });
                await CreditTransaction.create([{
                    userId: requireObjectId(userId),
                    listingId: parseHexObjectId(adId) ?? undefined,
                    creditPool: 'MONTHLY_FREE',
                    amount: 1,
                    type: 'DEBIT',
                    reason: 'Ad slot consumption',
                }], { session: activeSession });
            } else {
                const debit = await FEFOEntitlementConsumptionEngine.consumeFEFO({
                    userId, type: 'AD_POSTING', listingId: adId, reason: 'Ad slot consumption', session: activeSession,
                });
                if (!debit.success) throw new AppError('Purchased credits unavailable.', 409, 'INSUFFICIENT_CREDITS');
                const wallet = await adjustWalletCredits({ userId, delta: { adCredits: -1 }, session: activeSession });
                if (!wallet || wallet.adCredits < 0) throw new AppError('Wallet unavailable.', 503, 'SERVICE_UNAVAILABLE');
            }
        });

        void invalidatePlansWallet(userId);

        return { source };
    },
};
