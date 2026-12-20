import { GOVERNANCE, MS_IN_DAY } from '../../../../config/constants';
import Business from '../../../../models/Business';
import { mutateStatus } from '../../../listings/application/lifecycle/StatusMutationService';
import { BUSINESS_STATUS } from '@esparex/contracts';
import { ACTOR_TYPE, type ActorTypeValue } from '@esparex/contracts';

export const renewBusiness = async (id: string, actor: { type: ActorTypeValue; id: string }) => {
    const business = await Business.findById(id);
    if (!business) return null;

    // Standard renewal: +1 year from current expiry or now, whichever is later.
    const currentExpiry = business.expiresAt ? new Date(business.expiresAt).getTime() : 0;
    const baseDate = Math.max(currentExpiry, Date.now());
    const nextExpiry = new Date(baseDate + GOVERNANCE.BUSINESS.EXPIRY_DAYS * MS_IN_DAY);

    const result = await mutateStatus({
        domain: 'business',
        entityId: id,
        toStatus: BUSINESS_STATUS.LIVE,
        actor,
        reason: 'Business renewal extension',
        patch: {
            expiresAt: nextExpiry,
            isVerified: true,
            expiryWarningSentAt: null,
            expiryWarningCount: 0,
            lastExpiryWarningChannel: null,
        }
    });

    if (result && business.userId) {
        setImmediate(async () => {
            try {
                const { assignDefaultPlan } = await import('./BusinessSubscriptionService');
                await assignDefaultPlan(business.userId.toString());
            } catch {
                // Non-fatal async hook failure
            }
        });
    }

    return result;
};

export const expireBusinesses = async () => {
    const now = new Date();
    const expiring = await Business.find({
        status: BUSINESS_STATUS.LIVE,
        expiresAt: { $lt: now }
    }).lean();

    if (!expiring.length) return [];

    const processed = [];

    // Process each to ensure audit history
    for (const biz of expiring) {
        try {
            await mutateStatus({
                domain: 'business',
                entityId: biz._id.toString(),
                toStatus: BUSINESS_STATUS.EXPIRED,
                actor: { type: ACTOR_TYPE.SYSTEM },
                reason: 'Automated business expiry'
            });
            processed.push(biz);

            if (biz.userId) {
                setImmediate(async () => {
                    try {
                        const { expirePlan } = await import('./BusinessSubscriptionService');
                        await expirePlan(biz.userId.toString());
                    } catch {
                        // Non-fatal async hook failure
                    }
                });
            }
        } catch {
            // Skip failing ones to ensure bulk job finishes
        }
    }

    return processed;
};
