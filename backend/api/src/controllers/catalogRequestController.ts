import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { type ICatalogRequest } from '@esparex/core';
import { CatalogRequestService } from '@esparex/core';
import { sendSuccessResponse } from '../utils/respond';
import { sendErrorResponse } from '../utils/errorResponse';
import { logAdminAction } from '../utils/adminLogger';
import { AppError } from '@esparex/core';
import { approveCatalogRequest, markCatalogRequestDuplicate, rejectCatalogRequest } from '@esparex/core';
import { getAdminActorId, getParamId, sendControllerError } from './catalogRequestContext';

export { getAdminCatalogRequests, getAdminCatalogRequestById, getAdminCatalogRequestStats } from './catalogRequestQueries';
export const approveCatalogRequestByAdmin = async (req: Request, res: Response) => {
    try {
        const adminId = getAdminActorId(req);
        const body = req.body as { adminNotes?: string };

        const result = await approveCatalogRequest({
            requestId: getParamId(req),
            adminId,
            adminNotes: body.adminNotes,
        });

        return sendSuccessResponse(res, {
            request: result.request,
            approvedEntityId: result.resolvedEntityId,
            createdCanonicalEntity: result.createdCanonicalEntity,
        }, 'Catalog request approved successfully');
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

export const rejectCatalogRequestByAdmin = async (req: Request, res: Response) => {
    try {
        const adminId = getAdminActorId(req);
        const body = req.body as { rejectionReason: string; adminNotes?: string };

        const result = await rejectCatalogRequest({
            requestId: getParamId(req),
            adminId,
            rejectionReason: body.rejectionReason,
            adminNotes: body.adminNotes,
        });

        return sendSuccessResponse(res, {
            request: result.request,
        }, 'Catalog request rejected successfully');
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

export const markCatalogRequestMergedByAdmin = async (req: Request, res: Response) => {
    try {
        const adminId = getAdminActorId(req);
        const body = req.body as { duplicateOfEntityId?: string; mergedIntoEntityId?: string; adminNotes?: string };
        const targetEntityId = body.duplicateOfEntityId ?? body.mergedIntoEntityId;

        if (!targetEntityId) {
            throw new AppError('duplicateOfEntityId or mergedIntoEntityId is required', 400, 'DUPLICATE_TARGET_REQUIRED');
        }

        const result = await markCatalogRequestDuplicate({
            requestId: getParamId(req),
            adminId,
            duplicateOfEntityId: targetEntityId,
            adminNotes: body.adminNotes,
        });

        return sendSuccessResponse(res, {
            request: result.request,
            mergedIntoEntityId: result.resolvedEntityId,
            duplicateOfEntityId: result.resolvedEntityId,
        }, 'Catalog request merged into existing entity successfully');
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

const processBulkCatalogAction = async <T extends { request: ICatalogRequest; resolvedEntityId?: unknown }>(
    requestIds: string[],
    actionFn: (id: string) => Promise<T>
) => {
    const results = [];
    for (const requestId of requestIds) {
        try {
            await actionFn(requestId);
            results.push({ id: requestId, status: 'success' });
        } catch (err) {
            results.push({ id: requestId, status: 'error', message: err instanceof Error ? err.message : String(err) });
        }
    }
    return results;
};

export const bulkApproveCatalogRequestsByAdmin = async (req: Request, res: Response) => {
    try {
        const adminId = getAdminActorId(req);
        const { requestIds } = req.body as { requestIds: string[] };

        const results = await processBulkCatalogAction(
            requestIds,
            (requestId) => approveCatalogRequest({ requestId, adminId })
        );

        return sendSuccessResponse(res, { results }, `Processed ${requestIds.length} catalog requests`);
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

export const bulkRejectCatalogRequestsByAdmin = async (req: Request, res: Response) => {
    try {
        const adminId = getAdminActorId(req);
        const { requestIds, reason } = req.body as { requestIds: string[]; reason: string };

        const results = await processBulkCatalogAction(
            requestIds,
            (requestId) => rejectCatalogRequest({ requestId, adminId, rejectionReason: reason })
        );

        return sendSuccessResponse(res, { results }, `Processed ${requestIds.length} catalog requests`);
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

export const bulkMarkCatalogRequestsMergedByAdmin = async (req: Request, res: Response) => {
    try {
        const adminId = getAdminActorId(req);
        const { requestIds, mergedIntoEntityId, duplicateOfId } = req.body as {
            requestIds: string[];
            mergedIntoEntityId?: string;
            duplicateOfId?: string;
        };
        const targetEntityId = duplicateOfId ?? mergedIntoEntityId;

        if (!targetEntityId) {
            throw new AppError('duplicateOfId or mergedIntoEntityId is required', 400, 'DUPLICATE_TARGET_REQUIRED');
        }

        const results = await processBulkCatalogAction(
            requestIds,
            (requestId) => markCatalogRequestDuplicate({ requestId, adminId, duplicateOfEntityId: targetEntityId })
        );

        return sendSuccessResponse(res, { results }, `Processed ${requestIds.length} catalog requests`);
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

export const deleteCatalogRequestByAdmin = async (req: Request, res: Response) => {
    try {
        const id = getParamId(req);
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return sendErrorResponse(req, res, 400, 'Invalid catalog request ID');
        }

        const request = await CatalogRequestService.deleteCatalogRequestById(id);
        if (!request) {
            return sendErrorResponse(req, res, 404, 'Catalog request not found');
        }

        await logAdminAction({ req, action: 'DELETE_CATALOG_REQUEST', targetType: 'CatalogRequest', targetId: id, metadata: {
            requestedName: request.requestedName,
            requestType: request.requestType,
        }});

        return sendSuccessResponse(res, { id }, 'Catalog request deleted successfully');
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

export const bulkDeleteCatalogRequestsByAdmin = async (req: Request, res: Response) => {
    try {
        const { requestIds } = req.body as { requestIds: string[] };

        const { deletedCount } = await CatalogRequestService.bulkDeleteCatalogRequests(requestIds);

        await logAdminAction({ req, action: 'BULK_DELETE_CATALOG_REQUESTS', targetType: 'CatalogRequest', targetId: 'bulk', metadata: {
            deletedCount,
            requestIds,
        }});

        return sendSuccessResponse(res, { deletedCount }, `Deleted ${deletedCount} catalog requests`);
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};
