import { nextMonthlyResetDate } from '@esparex/core/domains/boosts';
import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { sendSuccessResponse } from '../../utils/respond';
import { sendErrorResponse } from '../../utils/errorResponse';
import { resolveBalances } from '@esparex/core/domains/entitlements';
import { getStorageSafeId } from './shared';
import type { AuthUser } from '../../types/auth.types';
import { resourceEnvelope, userBenefitsResponseSchema, type UserBenefitsResponseDTO } from '@esparex/contracts';

/**
 * Single entry point Benefit Resolver API (/api/v1/user/benefits/resolve).
 * Per ADR-003 & BR-006:
 * Aggregates Entitlements + UserPlan + posting snapshot into single client payload.
 */
export const resolveUserBenefits = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            sendErrorResponse(req, res, 401, 'Unauthorized');
            return;
        }

        const authUser = req.user as AuthUser;
        const userId = getStorageSafeId(authUser);

        if (!userId || !Types.ObjectId.isValid(userId)) {
            sendErrorResponse(req, res, 401, 'Invalid session');
            return;
        }

        // Resolve entitlement balances & subscription metadata via SSOT domain service
        const balances = await resolveBalances(userId);

        const { posting } = balances;

        const responsePayload: UserBenefitsResponseDTO = {
            userTier: balances.activePlanName ? balances.activePlanName : 'FREE_SELLER',
            capabilities: {
                canPostAd: posting.totalRemaining > 0,
                canCreateSmartAlert: balances.canCreateSmartAlert,
                canAccessBusinessPage: balances.hasActivePlan,
                analyticsTier: balances.hasActivePlan ? 'ADVANCED' : 'BASIC',
            },
            balances: {
                freeMonthlySlots: {
                    total: posting.freeLimit,
                    used: posting.freeUsed,
                    remaining: posting.freeRemaining,
                    resetsAt: nextMonthlyResetDate(),
                },
                purchasedAdCredits: {
                    remaining: balances.adCredits,
                    expires: null,
                },
                spotlightCredits: {
                    remaining: balances.spotlightCredits,
                    expires: null,
                },
                topAdCredits: {
                    remaining: balances.topAdCredits,
                    expires: null,
                },
                smartAlertSlots: {
                    used: balances.monthlyFreeAlertsUsed,
                    totalCap: balances.smartAlertSlots,
                },
            },
        };

        sendSuccessResponse(res, responsePayload, { schema: resourceEnvelope(userBenefitsResponseSchema) });
        return;
    } catch (err) {
        next(err);
    }
};
