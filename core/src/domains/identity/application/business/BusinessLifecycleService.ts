import { GOVERNANCE, MS_IN_DAY } from '../../../../config/constants';
import { isValidObjectId, requireObjectId } from '../../../../utils/idUtils';
import Business from '../../../../models/Business';
import User from '../../../../models/User';
import Ad from '../../../../models/Ad';
import { mutateStatus, mutateStatuses } from '../../../listings/application/lifecycle/StatusMutationService';
import { ACTOR_TYPE, BUSINESS_STATUS, LIFECYCLE_STATUS, Role } from '@esparex/contracts';

export { renewBusiness, expireBusinesses } from './BusinessExpiry';
export const tryLocalAutoApproveBusiness = async <T extends { _id?: unknown }>(business: T | null, userId: string): Promise<T | null> => {
    const { isLocalAutoApproveEnabled } = await import('../../../../config/env');
    if (!business?._id || !isLocalAutoApproveEnabled()) return business;
    try {
        const approved = await approveBusiness(String(business._id));
        if (approved) {
            const { assignDefaultPlan } = await import('./BusinessSubscriptionService');
            await assignDefaultPlan(userId);
            return (await Business.findById(business._id)) as T | null;
        }
    } catch {
        // Non-blocking local test fallback
    }
    return business;
};

const moderationActor = (moderatorId?: string) => isValidObjectId(moderatorId)
    ? { type: ACTOR_TYPE.ADMIN, id: moderatorId }
    : { type: ACTOR_TYPE.SYSTEM, id: undefined };

export const approveBusiness = async (id: string, moderatorId?: string) => {
    const existing = await Business.findById(id).lean();
    if (!existing) return null;
    if (existing.status === BUSINESS_STATUS.LIVE) {
        await User.findByIdAndUpdate(existing.userId, { role: Role.BUSINESS });
        return existing;
    }

    const expiresAt = new Date(Date.now() + GOVERNANCE.BUSINESS.EXPIRY_DAYS * MS_IN_DAY);

    const business = await mutateStatus({
        domain: 'business',
        entityId: id,
        toStatus: BUSINESS_STATUS.LIVE,
        actor: moderationActor(moderatorId),
        reason: 'Business profile approval',
        patch: {
            approvedAt: new Date(),
            expiresAt,
            isVerified: true
        }
    });

    if (!business) return null;

    await User.findByIdAndUpdate(business.userId, { role: Role.BUSINESS });
    return business;
};

export const rejectBusiness = async (id: string, reason: string, moderatorId?: string) => {
    const existing = await Business.findById(id).select('userId').lean();

    const business = await mutateStatus({
        domain: 'business',
        entityId: id,
        toStatus: BUSINESS_STATUS.REJECTED,
        actor: moderationActor(moderatorId),
        reason,
        patch: {
            rejectionReason: reason,
            isVerified: false
        }
    });

    if (existing?.userId) {
        await User.findByIdAndUpdate(existing.userId, { role: Role.USER });
    }

    return business;
};

export const withdrawBusiness = async (userId: string) => {
    const business = await Business.findOne({ userId, status: BUSINESS_STATUS.PENDING });
    if (!business) return null;

    const rawBusiness: unknown = business;
    await (rawBusiness as { softDelete(): Promise<void> }).softDelete();

    await User.findByIdAndUpdate(userId, {
        $unset: { businessId: 1 }
    });

    return business;
};

export const softDeleteBusiness = async (id: string) => {
    const business = await Business.findById(id);
    if (!business) return null;

    const rawBusiness: unknown = business;
    await (rawBusiness as { softDelete(): Promise<void> }).softDelete();

    await User.findByIdAndUpdate(business.userId, {
        $unset: { businessId: 1 },
        role: Role.USER
    });

    return business;
};

export const deactivateBusiness = async (userId: string) => {
    const business = await Business.findOne({ userId, status: BUSINESS_STATUS.LIVE });
    if (!business) return null;

    const result = await mutateStatus({
        domain: 'business',
        entityId: business._id.toString(),
        toStatus: BUSINESS_STATUS.DEACTIVATED,
        actor: { type: ACTOR_TYPE.USER, id: userId },
        reason: 'User-initiated business deactivation'
    });

    // Cascade status deactivation to listings owned by this business (SSOT: F09)
    const userAds = await Ad.find({
        sellerId: requireObjectId(userId),
        status: { $ne: LIFECYCLE_STATUS.DEACTIVATED }
    }).select('_id');
    if (userAds.length > 0) {
        await mutateStatuses(userAds.map(ad => ({
            domain: 'ad',
            entityId: ad._id.toString(),
            toStatus: LIFECYCLE_STATUS.DEACTIVATED,
            actor: { type: ACTOR_TYPE.USER, id: userId },
            reason: 'Cascaded business deactivation'
        })));
    }

    return result;
};

export const reactivateBusiness = async (userId: string) => {
    // Reactivate only if currently deactivated. If pending, it must go through admin.
    const business = await Business.findOne({ userId, status: BUSINESS_STATUS.DEACTIVATED });
    if (!business) return null;

    return await mutateStatus({
        domain: 'business',
        entityId: business._id.toString(),
        toStatus: BUSINESS_STATUS.LIVE,
        actor: { type: ACTOR_TYPE.USER, id: userId },
        reason: 'User-initiated business reactivation'
    });
};

export const closeBusiness = async (userId: string) => {
    const business = await Business.findOne({ userId, status: { $in: [BUSINESS_STATUS.LIVE, BUSINESS_STATUS.EXPIRED] } });
    if (!business) return null;

    const result = await mutateStatus({
        domain: 'business',
        entityId: business._id.toString(),
        toStatus: BUSINESS_STATUS.CLOSED,
        actor: { type: ACTOR_TYPE.USER, id: userId },
        reason: 'User-initiated business closure'
    });

    if (result) {
        await User.findByIdAndUpdate(userId, { role: Role.USER });
    }

    return result;
};
