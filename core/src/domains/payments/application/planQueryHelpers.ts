import type { ClientSession } from 'mongoose';
import UserPlan from '../../../models/UserPlan';
import { calculateUserPlan } from '../domain/policies/PlanEngine';
import logger from '../../../utils/logger';
import { AppError } from '../../../shared-kernel/errors/AppError';
import { isValidObjectId, requireObjectId } from '../../../utils/idUtils';
import Plan, { type IPlan } from '../../../models/Plan';

export const findPlanByIdOrCode = async (value: unknown): Promise<IPlan | null> => {
    if (typeof value !== 'string') {
        return null;
    }

    const normalized = value.trim();

    if (!normalized) {
        return null;
    }

    if (isValidObjectId(normalized)) {
        const plan = await Plan.findById(requireObjectId(normalized));
        if (plan) {
            return plan;
        }
    }

    return Plan.findOne({ code: { $eq: normalized } });
};

export const getActiveFreeDefaultPlan = async (): Promise<IPlan> => {
    const plan = await Plan.findOne({ type: "FREE_DEFAULT", isDefault: true, active: true, isSystemPlan: true });
    if (!plan) {
        logger.error('[CRITICAL] No active Default Free Plan found. Platform entitlement engine is degraded.', {
            alert: 'NO_ACTIVE_DEFAULT_PLAN',
            severity: 'CRITICAL',
        });
        throw new AppError(
            'No active Default Free Plan found. Please configure one in the admin panel.',
            500,
            'NO_ACTIVE_DEFAULT_PLAN'
        );
    }
    return plan;
};

type FreeLimit = 'maxAds' | 'maxServices' | 'maxParts' | 'smartAlerts';

export function configuredLimit(plan: IPlan, field: FreeLimit): number {
    const value = plan.limits?.[field];
    // A schema default on a pre-existing document is not an explicit Admin decision.
    if (plan.$isDefault?.(`limits.${field}`) || typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
        throw new AppError('Free allowance cannot be confirmed.', 503, 'SERVICE_UNAVAILABLE');
    }
    return value;
}

export async function inventoryLimits(userId: string, session?: ClientSession, plan = getActiveFreeDefaultPlan()) {
    const query = UserPlan.find({
        userId, status: 'active', $or: [{ endDate: { $gte: new Date() } }, { endDate: null }],
    }).populate<{ planId: IPlan | null }>('planId');
    if (session) query.session(session);
    const [free, rows] = await Promise.all([plan, query.lean()]);
    // Registration links the free plan too. Only stack separately purchased plan rights.
    const extras = calculateUserPlan(rows.flatMap(({ planId }) =>
        planId && planId.type !== 'FREE_DEFAULT' ? [planId] : []));
    return (field: 'maxServices' | 'maxParts') => configuredLimit(free, field) + extras[field];
}
