import { financialWritesHeld } from '../../../config/financialAvailability';
import { purchasedRights } from '../../entitlements/application/FEFOEntitlementConsumptionEngine';
import { configuredLimit, getActiveFreeDefaultPlan } from '../../payments/application/planQueryHelpers';
import { readMonthlyUsage } from '../../entitlements/application/EntitlementWalletWriter';
import Entitlement from '../../../models/Entitlement';

export function resolveSmartAlertSlots(freeAlertBase: number, used: number, activePaidSlots: number) {
    const freeRemaining = Math.max(0, freeAlertBase - used);
    const requiresWalletSlot = freeRemaining === 0;
    const paidHeld = activePaidSlots > 0 && financialWritesHeld();
    const remaining = freeRemaining + (paidHeld ? 0 : activePaidSlots);
    return {
        used, remaining, requiresWalletSlot, limit: freeAlertBase + activePaidSlots,
        held: requiresWalletSlot && paidHeld,
    };
}

export const fetchSmartAlertSlotState = async (userId: string, source = getActiveFreeDefaultPlan()) => {
    const freeAlertBase = configuredLimit(await source, 'smartAlerts');
    const [usage, rawEntitlements] = await Promise.all([
        readMonthlyUsage(userId, 'monthlyFreeAlertsUsed'),
        Entitlement.find({
            userId,
            type: 'SMART_ALERT_SLOT',
            ...purchasedRights(),
        }).lean(),
    ]);

    const activePaidSlots = rawEntitlements.reduce((total, entry) => total + entry.remaining, 0);

    return resolveSmartAlertSlots(freeAlertBase, usage.used, activePaidSlots);
};
