import { configuredLimit, getActiveFreeDefaultPlan } from '../../payments/application/planQueryHelpers';
import { getMonthlyCycleStart } from '../../entitlements/application/EntitlementWalletWriter';
import { walletPaidAlerts } from '@esparex/shared';
import { AppError } from '../../../shared-kernel/errors/AppError';
import UserWallet from '../../../models/UserWallet';
import Entitlement from '../../../models/Entitlement';

interface SmartAlertWalletSnapshot {
    lastMonthlyReset?: Date;
    smartAlertSlots?: unknown;
    monthlyFreeAlertsUsed?: unknown;
}

export interface SmartAlertSlotState {
    monthlyUsed: number;
    activePaidSlots: number;
    freeAlertBase: number;
}

export function monthlyAlertUsage(wallet: SmartAlertWalletSnapshot | null) {
    if (wallet?.lastMonthlyReset && wallet.lastMonthlyReset < getMonthlyCycleStart()) return 0;
    const used = wallet?.monthlyFreeAlertsUsed;
    if (typeof used !== 'number' || !Number.isSafeInteger(used) || used < 0) {
        throw new AppError('Alert usage unavailable.', 503, 'SERVICE_UNAVAILABLE');
    }
    return used;
}

export const fetchSmartAlertSlotState = async (userId: string, source = getActiveFreeDefaultPlan()): Promise<SmartAlertSlotState> => {
    const freeAlertBase = configuredLimit(await source, 'smartAlerts');
    const [wallet, rawEntitlements] = await Promise.all([
        UserWallet.findOne({ userId }).lean(),
        Entitlement.find({
            userId,
            type: 'SMART_ALERT_SLOT',
            status: 'ACTIVE',
            remaining: { $gt: 0 },
            $or: [{ expiresAt: { $gte: new Date() } }, { expiresAt: null }],
        }).lean(),
    ]);

    const entitlements = rawEntitlements as { remaining?: unknown }[];
    const activePaidSlots = entitlements.length > 0
        ? entitlements.reduce((acc, e) => acc + (typeof e.remaining === 'number' ? e.remaining : 0), 0)
        : walletPaidAlerts(wallet?.smartAlertSlots);

    return {
        monthlyUsed: monthlyAlertUsage(wallet),
        activePaidSlots,
        freeAlertBase,
    };
};
