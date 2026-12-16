import { Request, Response } from 'express';
import { respond } from "../../../utils/respond";
import { sendErrorResponse as sendContractErrorResponse } from "../../../utils/errorResponse";
import type { CatalogAdminEntity } from './catalogPortRepositories';
import { CATALOG_APPROVAL_STATUS } from '@esparex/contracts';
import { isAdminRole } from '@esparex/core';

export type CatalogRequest = Request & {
    user?: { role?: string; id?: string; _id?: string | { toString: () => string } };
    admin?: { id?: string; _id?: string | { toString: () => string } };
};

export type QueryRecord = Record<string, unknown>;

/** Entity id for audit logging — port entities carry `_id` (string). */
export const getEntityId = (item: CatalogAdminEntity | null | undefined): string | { toString(): string } | undefined => {
    if (!item) return undefined;
    return item._id ?? item.id;
};

export const applyCatalogStatusFilter = (
    targetQuery: QueryRecord,
    rawStatus: unknown,
    rawIsActive?: unknown,
    rawApprovalStatus?: unknown
) => {
    if (typeof rawIsActive === 'boolean') {
        targetQuery.isActive = rawIsActive;
    } else if (typeof rawIsActive === 'string') {
        const cleanIsActive = rawIsActive.trim().toLowerCase();
        if (cleanIsActive === 'true') targetQuery.isActive = true;
        if (cleanIsActive === 'false') targetQuery.isActive = false;
    }

    if (typeof rawApprovalStatus === 'string') {
        const cleanApproval = rawApprovalStatus.trim().toLowerCase();
        if (cleanApproval === 'approved' || cleanApproval === 'pending' || cleanApproval === 'rejected') {
            targetQuery.approvalStatus = cleanApproval;
        }
    }

    if (typeof rawStatus !== 'string') return;
    const status = rawStatus.trim().toLowerCase();
    if (!status || status === 'all') return;

    if (status === 'live' || status === 'active') {
        if (targetQuery.isActive === undefined) targetQuery.isActive = true;
        if (targetQuery.approvalStatus === undefined) targetQuery.approvalStatus = CATALOG_APPROVAL_STATUS.APPROVED;
        return;
    }
    if (status === 'inactive' || status === 'deactivated') {
        if (targetQuery.isActive === undefined) targetQuery.isActive = false;
        return;
    }
    if (status === 'pending') {
        if (targetQuery.approvalStatus === undefined) targetQuery.approvalStatus = CATALOG_APPROVAL_STATUS.PENDING;
        return;
    }
    if (status === 'rejected') {
        if (targetQuery.approvalStatus === undefined) targetQuery.approvalStatus = CATALOG_APPROVAL_STATUS.REJECTED;
    }
};

/**
 * Check if request has admin access
 */
export const hasAdminAccess = (req: Request): boolean => {
    const catalogRequest = req as CatalogRequest;
    const role = catalogRequest.user?.role;
    return isAdminRole(role);
};

/**
 * Extract admin actor ID from request context
 */
export const getAdminActorId = (req: Request): string | undefined => {
    const catalogRequest = req as CatalogRequest;
    const userId = catalogRequest.user?._id ?? catalogRequest.user?.id;
    if (typeof userId === 'string') return userId;
    if (userId && typeof userId.toString === 'function') return userId.toString();
    const adminEntry = catalogRequest.admin as { _id?: string | { toString(): string }; id?: string } | undefined;
    const adminId = adminEntry?._id ?? adminEntry?.id;
    if (typeof adminId === 'string') return adminId;
    if (adminId && typeof (adminId as { toString?: unknown }).toString === 'function') return (adminId).toString();
    return undefined;
};

// sendCatalogError is imported and re-exported from "../../../utils/errorResponse" (line above)

/**
 * Send Zod validation error response mapping issues to field-level details
 */
export const sendValidationError = (req: Request, res: Response, error: { issues: Array<{ path: PropertyKey[]; message: string }> }) => {
    sendContractErrorResponse(req, res, 400, 'Validation failed', {
        details: error.issues.map((issue) => ({
            field: issue.path.map(String).join('.'),
            message: issue.message
        }))
    });
};

/**
 * Send an empty paginated list response (common for invalid public filters)
 */
export const sendEmptyPublicList = (res: Response) => {
    res.status(200).json(respond({
        success: true,
        data: {
            items: [],
            total: 0
        }
    }));
};
