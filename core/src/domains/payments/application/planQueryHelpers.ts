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
    const plan = await Plan.findOne({ isDefault: true, active: true, isSystemPlan: true });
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
