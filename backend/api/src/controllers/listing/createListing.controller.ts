import { resourceEnvelope, listingProjectionSchema } from "@esparex/contracts";
import { Request, Response, NextFunction } from 'express';
import { AdOrchestrator, deriveLocationMetadata, generatePresignedUploadUrl, linkListingToCatalogRequests, resolveCatalogRequestsForSubmission } from '@esparex/core';

import { sendSuccessResponse } from "../../utils/respond";

import { LocationFacade } from "@esparex/shared";
import type { AuthUser } from '../../types/auth.types';
import { sendErrorResponse } from '../../utils/errorResponse';

const IMMUTABLE_SELLER_ID_MESSAGE =
    '`sellerId` is not accepted on user listing mutations. The authenticated session determines ownership.';

/**
 * POST /api/v1/listings
 */
export const createListing = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user as AuthUser;
        const body = req.body as Record<string, unknown>;

        // SSOT: Security guard to prevent seller impersonation
        if (Object.prototype.hasOwnProperty.call(body, 'sellerId')) {
            
            return sendErrorResponse(req, res, 400, IMMUTABLE_SELLER_ID_MESSAGE, {
                code: 'IMMUTABLE_SELLER_ID',
                details: [{ field: 'sellerId', message: IMMUTABLE_SELLER_ID_MESSAGE }]
            });
        }

        const normalizedLocation = LocationFacade.normalize(body.location);
        if (!normalizedLocation || !normalizedLocation.coordinates) {
            
            return sendErrorResponse(req, res, 400, 'Valid location with coordinates is required.', {
                code: 'INVALID_LOCATION',
                details: [{ field: 'location', message: 'Valid location with coordinates is required.' }]
            });
        }

        
        const meta = await deriveLocationMetadata(normalizedLocation.locationId, normalizedLocation.coordinates);
        if (meta.city && !normalizedLocation.city) normalizedLocation.city = meta.city;
        if (meta.state && !normalizedLocation.state) normalizedLocation.state = meta.state;

        body.location = normalizedLocation;

        // Only the resolver can associate this seller's listing with pending requests.
        delete body.pendingBrandRequestId;
        delete body.pendingModelRequestId;

        // Controller Orchestration: Resolve custom brand/model proposal requests prior to Ad creation
        if (body.customBrandName || body.customModelName) {
            
            const resolved = await resolveCatalogRequestsForSubmission({
                categoryId: String(body.categoryId || ''),
                brandId: body.brandId ? String(body.brandId) : undefined,
                customBrandName: typeof body.customBrandName === 'string' ? body.customBrandName : undefined,
                modelId: body.modelId ? String(body.modelId) : undefined,
                customModelName: typeof body.customModelName === 'string' ? body.customModelName : undefined,
                userId: user._id.toString(),
            });
            if (resolved.brandId) body.brandId = resolved.brandId;
            if (resolved.modelId) body.modelId = resolved.modelId;
            if (resolved.pendingBrandRequestId) body.pendingBrandRequestId = resolved.pendingBrandRequestId;
            if (resolved.pendingModelRequestId) body.pendingModelRequestId = resolved.pendingModelRequestId;
            delete body.customBrandName;
            delete body.customModelName;
        }

        const ad = await AdOrchestrator.createAd(body, {
            actor: 'USER',
            authUserId: user._id.toString(),
            sellerId: user._id.toString(),
            business: req.business && {
                _id: req.business._id,
                status: req.business.status,
                isVerified: req.business.isVerified,
                location: req.business.location,
                locationId: req.business.locationId,
            },
            ip: req.ip,
            deviceFingerprint: req.headers['user-agent'],
            idempotencyKey: req.headers['idempotency-key'] as string
        });

        // Backlink created Ad ID to Catalog Requests if any were generated
        const pendingRequestIds: string[] = [
            typeof body.pendingBrandRequestId === 'string' ? body.pendingBrandRequestId : undefined,
            typeof body.pendingModelRequestId === 'string' ? body.pendingModelRequestId : undefined,
        ].filter((id): id is string => Boolean(id));

        if (ad && pendingRequestIds.length > 0) {
            try {
                
                const createdAdId = (ad as { id?: string; _id?: string }).id ?? (ad as { _id?: string })._id;
                if (createdAdId) {
                    await linkListingToCatalogRequests(pendingRequestIds, createdAdId);
                }
            } catch {
                // Best-effort backlink; does not fail ad creation
            }
        }

        return sendSuccessResponse(res, ad, { schema: resourceEnvelope(listingProjectionSchema), message: 'Listing created successfully' }, 201);
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/v1/listings/upload-presign
 */
export const getPresignedUploadUrl = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const body = req.body as { fileType?: string; contentType?: string; folder?: string; adId?: string };
        const requestedType = body.contentType || body.fileType;
        if (!requestedType) {
            
            return sendErrorResponse(req, res, 400, 'contentType (or fileType) is required for upload presign.');
        }

        
        const user = req.user as AuthUser;
        const uploadFolder = body.folder || 'listings';
        const fileExtension = requestedType.split('/')[1] || 'jpg';
        const key = `${uploadFolder}/${user._id.toString()}/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExtension}`;

        const result = await generatePresignedUploadUrl(key, requestedType);
        return sendSuccessResponse(res, result);
    } catch (error) {
        next(error);
    }
};

