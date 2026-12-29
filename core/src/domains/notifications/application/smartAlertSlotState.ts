import { purchasedRights } from '../../entitlements/application/FEFOEntitlementConsumptionEngine';
import { configuredLimit, getActiveFreeDefaultPlan } from '../../payments/application/planQueryHelpers';
import { readMonthlyUsage } from '../../entitlements/application/EntitlementWalletWriter';
import Entitlement from '../../../models/Entitlement';

export interface SmartAlertSlotState {
    monthlyUsed: number;
    activePaidSlots: number;
    freeAlertBase: number;
}

export const fetchSmartAlertSlotState = async (userId: string, source = getActiveFreeDefaultPlan()): Promise<SmartAlertSlotState> => {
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

    return {
        monthlyUsed: usage.used,
        activePaidSlots,
        freeAlertBase,
    };
};
