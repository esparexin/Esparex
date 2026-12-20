import { GOVERNANCE } from '../../../../config/constants';
import type mongoose from 'mongoose';
import { parseHexObjectId, requireObjectId } from '../../../../utils/idUtils';
import UserPlan from '../../../../models/UserPlan';
import { syncPriorityScore } from './BusinessPlanSyncService';
import logger from '../../../../utils/logger';
import { daysFromNow } from './DefaultBusinessPlan';

export { assignDefaultPlan } from './DefaultBusinessPlan';
/**
 * Activates a purchased business plan after payment confirmation.
 *
 * Trigger: PaymentProcessingService post-payment hook (business plans only).
 * Does NOT handle wallet, transaction, or invoice logic — those remain in
 * PaymentProcessingService/WalletService.
 *
 * @param userId - The buyer's user ID.
 * @param planId - The purchased plan's ID.
 * @param durationDays - Plan validity period in days (from plan.durationDays).
 */
export async function upgradePlan(
    userId: string | mongoose.Types.ObjectId,
    planId: string | mongoose.Types.ObjectId,
    durationDays = GOVERNANCE.BUSINESS.EXPIRY_DAYS
): Promise<void> {
    const userIdStr = userId.toString();
    const planIdStr = planId.toString();

    const planObjId = parseHexObjectId(planIdStr);
    if (!planObjId) {
        logger.error('BusinessSubscriptionService.upgradePlan: invalid planId format', {
            userId: userIdStr,
            planId: planIdStr,
        });
        return;
    }

    try {
        const now = new Date();
        const targetEndDate = daysFromNow(durationDays);

        const query = UserPlan.findOne({
            userId: userIdStr,
            planId: planObjId,
        });
        const existing = query && typeof query.lean === 'function' ? await query.lean() : null;

        // Idempotency check: if plan is already active and valid beyond target date, preserve existing end date
        const newEndDate = existing?.endDate && new Date(existing.endDate) > targetEndDate
            ? new Date(existing.endDate)
            : targetEndDate;

        await UserPlan.findOneAndUpdate(
            { userId: userIdStr, planId: planObjId },
            {
                $set: {
                    startDate: existing?.startDate || now,
                    endDate: newEndDate,
                    status: 'active',
                },
            },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        );

        logger.info('BusinessSubscriptionService.upgradePlan: plan activated (idempotent)', {
            userId: userIdStr,
            planId: planIdStr,
            endDate: newEndDate.toISOString(),
            isExisting: Boolean(existing),
        });
    } catch (err) {
        logger.error('BusinessSubscriptionService.upgradePlan: failed', {
            userId: userIdStr,
            planId: planIdStr,
            error: err instanceof Error ? err.message : String(err),
        });
        throw err;
    }

    setImmediate(() => {
        void syncPriorityScore(userIdStr);
    });
}

/**
 * Extends the active business plan on renewal.
 *
 * Trigger: BusinessLifecycleService.renewBusiness().
 * Extends from current endDate (or now) by durationDays.
 *
 * @param userId - The seller's user ID.
 * @param planId - The plan being renewed.
 * @param durationDays - Days to extend (from plan.durationDays).
 */
export async function renewPlan(
    userId: string | mongoose.Types.ObjectId,
    planId: string | mongoose.Types.ObjectId,
    durationDays = GOVERNANCE.BUSINESS.EXPIRY_DAYS
): Promise<void> {
    const userIdStr = userId.toString();
    const planObjId = requireObjectId(planId.toString());

    try {
        const existing = await UserPlan.findOne({
            userId: userIdStr,
            planId: planObjId,
            status: { $in: ['active', 'expired'] },
        }).lean();

        const baseDate =
            existing?.endDate && new Date(existing.endDate) > new Date()
                ? new Date(existing.endDate)
                : new Date();

        const newEndDate = new Date(baseDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

        await UserPlan.findOneAndUpdate(
            { userId: userIdStr, planId: planObjId },
            {
                $set: {
                    startDate: new Date(),
                    endDate: newEndDate,
                    status: 'active',
                },
            },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        );

        logger.debug('BusinessSubscriptionService.renewPlan: plan renewed', {
            userId: userIdStr,
            planId: planId.toString(),
            newEndDate,
        });
    } catch (err) {
        logger.error('BusinessSubscriptionService.renewPlan: failed', {
            userId: userIdStr,
            planId: planId.toString(),
            error: err instanceof Error ? err.message : String(err),
        });
    }

    setImmediate(() => {
        void syncPriorityScore(userIdStr);
    });
}

/**
 * Expires all active business plans for a user when their business
 * subscription lapses.
 *
 * Trigger: BusinessLifecycleService.expireBusinesses().
 *
 * GOVERNANCE: This function must never modify business.isVerified.
 * Verification is a permanent trust record. The badge disappears because
 * no active plan grants businessBadge:true, not because isVerified changes.
 *
 * @param userId - The seller whose plans have lapsed.
 */
export async function expirePlan(
    userId: string | mongoose.Types.ObjectId
): Promise<void> {
    const userIdStr = userId.toString();

    try {
        // Identify business plan IDs for this user by joining Plan collection
        const activeUserPlans = await UserPlan.find({
            userId: userIdStr,
            status: 'active',
        })
            .populate<{ planId: { _id: mongoose.Types.ObjectId; userType?: string } }>('planId', 'userType')
            .lean();

        const businessPlanIds = activeUserPlans
            .filter((up) => (up.planId as { userType?: string })?.userType === 'business')
            .map((up) => (up.planId as { _id: mongoose.Types.ObjectId })._id);

        if (businessPlanIds.length === 0) {
            return;
        }

        await UserPlan.updateMany(
            {
                userId: userIdStr,
                planId: { $in: businessPlanIds },
                status: 'active',
            },
            { $set: { status: 'expired' } }
        );

        logger.debug('BusinessSubscriptionService.expirePlan: business plans expired', {
            userId: userIdStr,
            count: businessPlanIds.length,
        });
    } catch (err) {
        logger.error('BusinessSubscriptionService.expirePlan: failed', {
            userId: userIdStr,
            error: err instanceof Error ? err.message : String(err),
        });
    }

    // Sync priority to Free plan fallback — resolved from DB, not hardcoded
    setImmediate(() => {
        void syncPriorityScore(userIdStr);
    });
}
