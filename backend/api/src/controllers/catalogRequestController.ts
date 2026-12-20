import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import {
    AppError, CatalogRequestService,
    approveCatalogRequest, markCatalogRequestDuplicate, rejectCatalogRequest,
} from '@esparex/core';
import {
    catalogRequestResponses, type CatalogRequestData, type approveCatalogRequestSchema, type rejectCatalogRequestSchema,
    type markCatalogRequestDuplicateSchema, type bulkCatalogRequestIdsSchema,
    type bulkRejectCatalogRequestSchema, type bulkMarkCatalogRequestDuplicateSchema,
} from '@esparex/contracts';
import type { z } from 'zod';
import { sendSuccessResponse } from '../utils/respond';
import { sendErrorResponse } from '../utils/errorResponse';
import { logAdminAction } from '../utils/adminLogger';
import { getAdminActorId, getParamId, sendControllerError } from './catalogRequestContext';

export { getAdminCatalogRequests, getAdminCatalogRequestById, getAdminCatalogRequestStats } from './catalogRequestQueries';
type ValidatedRequest<S extends z.ZodType> = Request<Request['params'], unknown, z.output<S>>;

export const approveCatalogRequestByAdmin = async (req: ValidatedRequest<typeof approveCatalogRequestSchema>, res: Response) => {
    try {
        const adminId = getAdminActorId(req);
        const { body } = req;

        const result = await approveCatalogRequest({
            requestId: getParamId(req),
            adminId,
            adminNotes: body.adminNotes,
        });

        return sendSuccessResponse(res, {
            request: result.request,
            approvedEntityId: result.resolvedEntityId,
            createdCanonicalEntity: result.createdCanonicalEntity,
        }, { schema: catalogRequestResponses.approve, message: 'Catalog request approved successfully' });
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

export const rejectCatalogRequestByAdmin = async (req: ValidatedRequest<typeof rejectCatalogRequestSchema>, res: Response) => {
    try {
        const adminId = getAdminActorId(req);
        const { body } = req;

        const result = await rejectCatalogRequest({
            requestId: getParamId(req),
            adminId,
            rejectionReason: body.rejectionReason,
            adminNotes: body.adminNotes,
        });

        return sendSuccessResponse(res, {
            request: result.request,
        }, { schema: catalogRequestResponses.reject, message: 'Catalog request rejected successfully' });
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

export const markCatalogRequestMergedByAdmin = async (req: ValidatedRequest<typeof markCatalogRequestDuplicateSchema>, res: Response) => {
    try {
        const adminId = getAdminActorId(req);
        const { body } = req;

        const result = await markCatalogRequestDuplicate({
            requestId: getParamId(req),
            adminId,
            duplicateOfEntityId: body.duplicateOfEntityId,
            adminNotes: body.adminNotes,
        });

        return sendSuccessResponse(res, {
            request: result.request,
            mergedIntoEntityId: result.resolvedEntityId,
            duplicateOfEntityId: result.resolvedEntityId,
        }, { schema: catalogRequestResponses.merge, message: 'Catalog request merged into existing entity successfully' });
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

async function processBulkCatalogAction(
    req: ValidatedRequest<typeof bulkCatalogRequestIdsSchema>,
    res: Response,
    action: (input: { requestId: string; adminId: string }) => Promise<unknown>
) {
    try {
        const adminId = getAdminActorId(req);
        const results: CatalogRequestData<'bulk'>['results'] = [];
        for (const requestId of req.body.requestIds) {
            try {
                await action({ requestId, adminId });
                results.push({ id: requestId, status: 'success' });
            } catch (error) {
                const message = error instanceof AppError && error.statusCode < 500
                    ? error.message : 'Catalog request operation failed';
                results.push({ id: requestId, status: 'error', message });
            }
        }
        return sendSuccessResponse(res, { results }, {
            schema: catalogRequestResponses.bulk,
            message: `Processed ${results.length} catalog requests`,
        });
    } catch (error) {
        return sendControllerError(req, res, error);
    }
}

export const bulkApproveCatalogRequestsByAdmin = (req: ValidatedRequest<typeof bulkCatalogRequestIdsSchema>, res: Response) =>
    processBulkCatalogAction(req, res, approveCatalogRequest);

export const bulkRejectCatalogRequestsByAdmin = (req: ValidatedRequest<typeof bulkRejectCatalogRequestSchema>, res: Response) =>
    processBulkCatalogAction(req, res, input => rejectCatalogRequest({ ...input, rejectionReason: req.body.reason }));

export const bulkMarkCatalogRequestsMergedByAdmin = (
    req: ValidatedRequest<typeof bulkMarkCatalogRequestDuplicateSchema>, res: Response
) => processBulkCatalogAction(req, res, input => markCatalogRequestDuplicate({
    ...input, duplicateOfEntityId: req.body.duplicateOfId,
}));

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

        return sendSuccessResponse(res, { id }, { schema: catalogRequestResponses.delete, message: 'Catalog request deleted successfully' });
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

export const bulkDeleteCatalogRequestsByAdmin = async (req: ValidatedRequest<typeof bulkCatalogRequestIdsSchema>, res: Response) => {
    try {
        const { requestIds } = req.body;

        const { deletedCount } = await CatalogRequestService.bulkDeleteCatalogRequests(requestIds);

        await logAdminAction({ req, action: 'BULK_DELETE_CATALOG_REQUESTS', targetType: 'CatalogRequest', targetId: 'bulk', metadata: {
            deletedCount,
            requestIds,
        }});

        return sendSuccessResponse(res, { deletedCount }, { schema: catalogRequestResponses.bulkDelete, message: `Deleted ${deletedCount} catalog requests` });
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};
