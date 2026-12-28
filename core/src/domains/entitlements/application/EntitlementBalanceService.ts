import { requireObjectId } from '../../../utils/idUtils';
import Entitlement from '../../../models/Entitlement';
import { readPostingSnapshot, type AdPostingBalance } from '../../boosts/application/services/AdSlotService';
import { configuredLimit } from '../../payments/application/planQueryHelpers';
import { monthlyAlertUsage } from '../../notifications/application/smartAlertSlotState';
import UserPlan from '../../../models/UserPlan';
import Plan from '../../../models/Plan';

export interface ResolvedBalances {
    adCredits: number;
    spotlightCredits: number;
    topAdCredits: number;
    smartAlertSlots: number;
    monthlyFreeAlertsUsed: number;
    monthlyFreeAdsUsed: number;
    posting: AdPostingBalance;
    activePlanName: string | null;
    hasActivePlan: boolean;
}

/**
 * EntitlementBalanceService
 * 
 * SSOT read-through service for all entitlement balance queries.
 * Aggregates active Entitlements (authoritative ledger) for paid credits.
 * Reads UserWallet strictly for monthly free slot usage.
 * Resolves active UserPlan subscription metadata.
 */
export async function resolveBalances(userId: string): Promise<ResolvedBalances> {
    const userObjId = requireObjectId(userId);

    const idFilter = { $in: [userObjId, userId] };

    const [entitlements, { balance: posting, wallet, freePlan }, userPlan] = await Promise.all([
        Entitlement.find({
            userId: idFilter,
            status: 'ACTIVE',
            remaining: { $gt: 0 },
        }).lean(),
        readPostingSnapshot(userId),
        UserPlan.findOne({ userId: idFilter, status: 'active' }).lean(),
    ]);

    const adCredits = entitlements
        .filter((e) => e.type === 'AD_POSTING' && e.sourceType === 'PURCHASED_PACK')
        .reduce((sum, e) => sum + Number(e.remaining ?? 0), 0);

    const spotlightCredits = entitlements
        .filter((e) => e.type === 'SPOTLIGHT_CAT' || e.type === 'SPOTLIGHT_HP')
        .reduce((sum, e) => sum + Number(e.remaining ?? 0), 0);

    const topAdCredits = entitlements
        .filter((e) => e.type === 'PUSH_TO_TOP')
        .reduce((sum, e) => sum + Number(e.remaining ?? 0), 0);

    const smartAlertSlots = configuredLimit(freePlan, 'smartAlerts') + entitlements
        .filter((e) => e.type === 'SMART_ALERT_SLOT' && (!e.expiresAt || e.expiresAt >= new Date()))
        .reduce((sum, e) => sum + Number(e.remaining ?? 0), 0);



    let activePlanName: string | null = null;
    if (userPlan?.planId) {
        const planDetails = await Plan.findById(userPlan.planId).lean();
        if (planDetails?.name) {
            activePlanName = String(planDetails.name);
        }
    }

    return {
        adCredits,
        spotlightCredits,
        topAdCredits,
        smartAlertSlots,
        monthlyFreeAlertsUsed: monthlyAlertUsage(wallet),
        monthlyFreeAdsUsed: posting.freeUsed,
        posting,
        activePlanName,
        hasActivePlan: Boolean(userPlan),
    };
}
