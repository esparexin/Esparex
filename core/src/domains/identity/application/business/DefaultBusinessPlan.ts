import { GOVERNANCE, MS_IN_DAY } from '../../../../config/constants';
import type mongoose from 'mongoose';
import Plan from '../../../../models/Plan';
import UserPlan from '../../../../models/UserPlan';
import { syncPriorityScore } from './BusinessPlanSyncService';
import logger from '../../../../utils/logger';

/**
 * BUSINESS SUBSCRIPTION SERVICE
 *
 * Owns the full lifecycle of business subscription plans:
 * assign, upgrade, renew, expire.
 *
 * This service orchestrates existing primitives (UserPlan CRUD,
 * PlanEngine, BusinessPlanSyncService). It adds no new payment,
 * wallet, invoice, or gateway logic.
 *
 * Governance (binding):
 * - Must never read or write business.isVerified.
 * - Verification is a permanent trust record controlled only by
 *   explicit Admin actions. Subscription lifecycle events must
 *   never modify it.
 * - All plan selection is dynamic — never hardcode plan codes.
 */

// ─── Internal helpers ─────────────────────────────────────────────────────────
export function daysFromNow(days: number): Date {
    return new Date(Date.now() + days * MS_IN_DAY);
}

/**
 * Resolves the default business plan dynamically.
 * Admin controls which plan is the default via isDefault flag.
 */
async function resolveDefaultBusinessPlan() {
    return Plan.findOne({
        isDefault: true,
        userType: 'business',
        active: true,
    }).lean();
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Assigns the default business plan to a user on business approval.
 *
 * Trigger: business approval (approveBusiness in adminBusiness service).
 * Identifies the default plan dynamically — Admin controls the default.
 *
 * @param userId - The business owner's user ID.
 */
export async function assignDefaultPlan(
    userId: string | mongoose.Types.ObjectId
): Promise<void> {
    const userIdStr = userId.toString();

    try {
        const defaultPlan = await resolveDefaultBusinessPlan();

        if (!defaultPlan) {
            logger.warn('BusinessSubscriptionService.assignDefaultPlan: no default business plan found', {
                userId: userIdStr,
            });
            return;
        }

        const now = new Date();
        const planId = (defaultPlan as { _id: mongoose.Types.ObjectId })._id;
        const durationDays = (defaultPlan as { durationDays?: number }).durationDays ?? GOVERNANCE.BUSINESS.EXPIRY_DAYS;

        await UserPlan.findOneAndUpdate(
            { userId: userIdStr, planId },
            {
                $set: {
                    startDate: now,
                    endDate: daysFromNow(durationDays),
                    status: 'active',
                },
            },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        );

        logger.debug('BusinessSubscriptionService.assignDefaultPlan: plan assigned', {
            userId: userIdStr,
            planCode: (defaultPlan as { code?: string }).code,
        });
    } catch (err) {
        logger.error('BusinessSubscriptionService.assignDefaultPlan: failed', {
            userId: userIdStr,
            error: err instanceof Error ? err.message : String(err),
        });
        // Non-fatal on approval — plan assignment does not block business go-live.
    }

    // Fire-and-forget: sync ad priority scores asynchronously
    setImmediate(() => {
        void syncPriorityScore(userIdStr);
    });
}
