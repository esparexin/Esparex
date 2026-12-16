import { logger } from '@esparex/core';
import { Business, ApiResponse } from "@esparex/contracts";
import { normalizeRole, isAdminRole } from '@esparex/core';
import { respond } from "../../utils/respond";
import { Request, Response } from 'express';
import * as businessCoreService from '@esparex/core';
import { getSingleParam } from '../../utils/requestParams';
import { sendErrorResponse } from "../../utils/errorResponse";
import { resolveDuplicateBusinessMessage, serializeBusinessForOwner } from './shared';
import { getUserPhoneVerification } from '@esparex/core/domains/identity';
import { verifyBusinessOwnership } from './businessOwnership';

export { withdrawBusiness, deactivateBusiness, reactivateBusiness, closeBusiness, renewBusiness } from './businessLifecycleController';
export const registerBusiness = async (req: Request, res: Response) => {
    try {
        const authUser = req.user;
        if (!authUser) {
            sendErrorResponse(req, res, 401, 'Unauthorized');
            return;
        }

        // Fetch user with mobile verification status (not in JWT/middleware)
        const user = await getUserPhoneVerification(authUser._id.toString());
        if (!user) {
            sendErrorResponse(req, res, 401, 'User not found');
            return;
        }

        // Spam prevention: Require mobile verification before business registration
        if (!user.isPhoneVerified) {
            sendErrorResponse(req, res, 403, 'Phone verification required before registering a business', {
                code: 'PHONE_NOT_VERIFIED'
            });
            return;
        }

        // Spam prevention: Force mobile to user's verified mobile (prevent tampering)
        const verifiedPayload = {
            ...(req.body as Record<string, unknown>),
            mobile: user.mobile
        };

        const business = await businessCoreService.registerBusiness(verifiedPayload, authUser._id.toString());

        const rawBiz: unknown = serializeBusinessForOwner(business);
        const response = respond<ApiResponse<Business>>({
            success: true,
            data: rawBiz as Business,
            message: 'Business application submitted successfully. Pending approval.'
        });

        res.status(201).json(response);
    } catch (error: unknown) {
        const duplicateMessage = resolveDuplicateBusinessMessage(error);
        if (duplicateMessage) {
            sendErrorResponse(req, res, 409, duplicateMessage, {
                code: 'BUSINESS_DUPLICATE_CONSTRAINT'
            });
            return;
        }
        const message = error instanceof Error ? error.message : undefined;
        logger.error('Register Business Error:', error);
        sendErrorResponse(req, res, 500, message || 'Failed to register business');
    }
};

export const updateBusiness = async (req: Request, res: Response) => {
    try {
        const id = getSingleParam(req, res, 'id', { error: 'Invalid Business ID format' });
        if (!id) return;

        const { business, user } = await verifyBusinessOwnership(req, res, id);
        if (!business || !user) return;

        // Allow pending edits - users can update their application before admin review
        // Status remains 'pending' so admin still needs to approve

        // 🔒 Suspended businesses cannot be edited by the owner — mirrors frontend canEditBusiness()
        // Only admin may update a suspended business (e.g. to correct data before un-suspending)
        const role = normalizeRole(user.role);
        const isAdmin = isAdminRole(role);
        if (business.status === 'suspended' && !isAdmin) {
            sendErrorResponse(req, res, 403, 'Cannot edit a suspended business profile', { code: 'BUSINESS_SUSPENDED' });
            return;
        }

        const allowedUpdates = [
            'name', 'description', 'businessTypes',
            'location',
            'mobile', 'email', 'website', 'gstNumber', 'registrationNumber', 'workingHours',
            'images', 'documents'
        ];

        const filteredUpdates: Record<string, unknown> = {};
        const bodyRecord = req.body as Record<string, unknown>;
        allowedUpdates.forEach(key => {
            if (Object.prototype.hasOwnProperty.call(bodyRecord, key)) {
                filteredUpdates[key] = bodyRecord[key];
            }
        });

        // Note: Sensitive status mutation checks moved to `businessService.ts`.

        const updated = await businessCoreService.updateBusinessById(id, filteredUpdates);

        const rawUpdatedBiz: unknown = serializeBusinessForOwner(updated);
        const response = respond<ApiResponse<Business>>({
            success: true,
            data: rawUpdatedBiz as Business
        });

        res.json(response);
    } catch (error: unknown) {
        const duplicateMessage = resolveDuplicateBusinessMessage(error);
        if (duplicateMessage) {
            sendErrorResponse(req, res, 409, duplicateMessage, {
                code: 'BUSINESS_DUPLICATE_CONSTRAINT'
            });
            return;
        }
        sendErrorResponse(req, res, 500, 'Failed to update business');
    }
};
