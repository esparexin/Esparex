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
