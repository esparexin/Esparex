import { getObjectIdParam } from '../../../utils/requestParams';
import { Request, Response } from 'express';
import { z } from 'zod';
import { sendSuccessResponse } from "../../../utils/respond";
import { sendErrorResponse as sendContractErrorResponse, sendCatalogError } from "../../../utils/errorResponse";
import type { CatalogAdminEntity, CatalogAdminRepository } from './catalogPortRepositories';
import { CATALOG_APPROVAL_STATUS } from '@esparex/contracts';
import { deriveApprovalStatus } from '@esparex/core';
import { logAdminAction, type LogAdminActionParams } from '../../../utils/adminLogger';
import { hasAdminAccess, getEntityId, sendValidationError } from './catalogRequestHelpers';

/**
 * GENERIC TOGGLE STATUS — data access via the catalog repository port (P1-8).
 */
export async function handleCatalogToggleStatus(
    req: Request,
    res: Response,
    repository: CatalogAdminRepository,
    options: {
        auditAction?: string;
        postOp?: (item: CatalogAdminEntity) => void | Promise<void>;
    } = {}
) {
    try {
        if (!hasAdminAccess(req)) {
            return sendContractErrorResponse(req, res, 403, 'Admin access required');
        }

        const id = getObjectIdParam(req, res);
        if (!id) return;
        const item = await repository.findById(id);
        if (!item) {
            return sendContractErrorResponse(req, res, 404, `${repository.entityName} not found`);
        }

        const isActive = !item.isActive;

        if (isActive && repository.supportsCategoryIds && (!item.categoryIds || item.categoryIds.length === 0)) {
            return sendContractErrorResponse(req, res, 400, 'Cannot activate brand/model with no assigned categories');
        }

        const approvalStatus = deriveApprovalStatus({
            approvalStatus: item.approvalStatus,
            isActive: item.isActive,
            fallback: CATALOG_APPROVAL_STATUS.APPROVED,
        });
        const nextState: Record<string, unknown> = { isActive };
        if (repository.supportsApprovalStatus) {
            nextState.approvalStatus = approvalStatus;
        }

        await repository.update(id, nextState);

        if (options.postOp) void options.postOp(item);

        if (options.auditAction) {
            void logAdminAction({ req, action: options.auditAction, targetType: repository.entityName as LogAdminActionParams['targetType'], targetId: getEntityId(item), metadata: { isActive, approvalStatus }});
        }

        return sendSuccessResponse(res, nextState, `${repository.entityName} status updated to ${isActive ? 'active' : 'inactive'}`);
    } catch (error) {
        return sendCatalogError(req, res, error);
    }
}

/**
 * GENERIC DELETE — data access via the catalog repository port (P1-8).
 */
export async function handleCatalogDelete(
    req: Request,
    res: Response,
    repository: CatalogAdminRepository,
    checkDependencies?: (id: string) => Promise<{ count: number; details: unknown }>,
    options: {
        auditAction?: string;
        postOp?: (item: CatalogAdminEntity) => void | Promise<void>;
    } = {}
) {
    try {
        if (!hasAdminAccess(req)) {
            return sendContractErrorResponse(req, res, 403, 'Admin access required');
        }

        const id = getObjectIdParam(req, res);
        if (!id) return;

        if (checkDependencies) {
            const deps = await checkDependencies(id);
            if (deps.count > 0) {
                return sendContractErrorResponse(req, res, 400, `Cannot delete ${repository.entityName} with active dependencies`, { details: deps.details });
            }
        }

        const softDeleteUpdate: Record<string, unknown> = {
            isDeleted: true,
            deletedAt: new Date(),
            isActive: false,
        };

        const item = await repository.update(id, softDeleteUpdate);
        if (!item) {
            const alreadyDeletedDoc = await repository.findByIdIncludingDeleted(id);
            if (alreadyDeletedDoc && alreadyDeletedDoc.isDeleted) {
                if (options.postOp) void options.postOp(alreadyDeletedDoc);
                return sendSuccessResponse(res, { alreadyDeleted: true }, `${repository.entityName} was already deleted`);
            }
            return sendContractErrorResponse(req, res, 404, `${repository.entityName} not found`);
        }

        if (options.postOp) void options.postOp(item);

        if (options.auditAction) {
            void logAdminAction({ req, action: options.auditAction, targetType: repository.entityName as LogAdminActionParams['targetType'], targetId: getEntityId(item)});
        }

        return sendSuccessResponse(res, null, `${repository.entityName} deleted successfully`);
    } catch (error) {
        return sendCatalogError(req, res, error);
    }
}

/**
 * GENERIC REVIEW (APPROVE/REJECT) — data access via the catalog repository port (P1-8).
 */
export async function handleCatalogReview(
    req: Request,
    res: Response,
    repository: CatalogAdminRepository,
    action: 'APPROVE' | 'REJECT',
    options: {
        schema?: z.ZodTypeAny;
        auditAction?: string;
        postOp?: (item: CatalogAdminEntity) => void | Promise<void>;
    } = {}
) {
    try {
        if (!hasAdminAccess(req)) {
            return sendContractErrorResponse(req, res, 403, 'Admin access required');
        }

        let updates: Record<string, unknown> = {};
        if (action === 'APPROVE') {
            updates = {
                approvalStatus: CATALOG_APPROVAL_STATUS.APPROVED,
                isActive: true
            };
        } else {
            const parsed = options.schema?.safeParse(req.body);
            if (parsed && !parsed.success) {
                return sendValidationError(req, res, parsed.error);
            }
            updates = {
                approvalStatus: CATALOG_APPROVAL_STATUS.REJECTED,
                isActive: false,
                rejectionReason: (parsed?.data as { reason?: string } | undefined)?.reason || (req.body as { reason?: string })?.reason
            };
        }

        const id = getObjectIdParam(req, res);
        if (!id) return;
        const item = await repository.update(id, updates);
        if (!item) {
            return sendContractErrorResponse(req, res, 404, `${repository.entityName} not found`);
        }

        if (options.postOp) void options.postOp(item);

        if (options.auditAction) {
            void logAdminAction({ req, action: options.auditAction, targetType: repository.entityName as LogAdminActionParams['targetType'], targetId: getEntityId(item), metadata: { updates }});
        }

        return sendSuccessResponse(res, item, `${repository.entityName} ${action.toLowerCase()}d successfully`);
    } catch (error) {
        return sendCatalogError(req, res, error);
    }
}
