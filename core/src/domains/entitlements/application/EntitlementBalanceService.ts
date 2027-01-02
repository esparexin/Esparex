import { resolveSmartAlertSlots } from '../../notifications/application/smartAlertSlotState';
import { activeRights } from './FEFOEntitlementConsumptionEngine';
import { requireObjectId } from '../../../utils/idUtils';
import Entitlement from '../../../models/Entitlement';
import { readPostingSnapshot, type AdPostingBalance } from '../../boosts/application/services/AdSlotService';
import { configuredLimit } from '../../payments/application/planQueryHelpers';
import UserPlan from '../../../models/UserPlan';
import Plan from '../../../models/Plan';

export interface ResolvedBalances {
    adCredits: number;
    spotlightCredits: number;
    topAdCredits: number;
    smartAlertSlots: number;
    canCreateSmartAlert: boolean;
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
 * Uses the posting snapshot for both UTC usage totals.
 * Resolves active UserPlan subscription metadata.
 */
export async function resolveBalances(userId: string): Promise<ResolvedBalances> {
    const userObjId = requireObjectId(userId);

    const idFilter = { $in: [userObjId, userId] };

    const [entitlements, { balance: posting, monthlyFreeAlertsUsed, freePlan }, userPlan] = await Promise.all([
        Entitlement.find({
            userId: idFilter,
            ...activeRights(),
        }).lean(),
        readPostingSnapshot(userId),
        UserPlan.findOne({ userId: idFilter, status: 'active' }).lean(),
    ]);

    const adCredits = posting.paidCredits;

    const spotlightCredits = entitlements
        .filter((e) => e.type === 'SPOTLIGHT_CAT' || e.type === 'SPOTLIGHT_HP')
        .reduce((sum, e) => sum + Number(e.remaining ?? 0), 0);

    const topAdCredits = entitlements
        .filter((e) => e.type === 'PUSH_TO_TOP')
        .reduce((sum, e) => sum + Number(e.remaining ?? 0), 0);

    const paidAlerts = entitlements
        .filter((e) => e.type === 'SMART_ALERT_SLOT' && e.sourceType === 'PURCHASED_PACK')
        .reduce((sum, e) => sum + e.remaining, 0);
    const alerts = resolveSmartAlertSlots(configuredLimit(freePlan, 'smartAlerts'), monthlyFreeAlertsUsed, paidAlerts);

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
        smartAlertSlots: alerts.limit,
        canCreateSmartAlert: alerts.remaining > 0,
        monthlyFreeAlertsUsed,
        monthlyFreeAdsUsed: posting.freeUsed,
        posting,
        activePlanName,
        hasActivePlan: Boolean(userPlan),
    };
}
