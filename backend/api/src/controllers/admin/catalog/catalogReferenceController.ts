import { sendCatalogResource } from '../../../utils/respond';
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { invalidateItemCatalogCache } from './shared';
import { serviceTypeRepository } from './catalogPortRepositories';
import { sendCatalogError, sendEmptyPublicList, QueryRecord, handleCatalogCreate, handleCatalogUpdate, handleCatalogToggleStatus, handleCatalogDelete, handlePaginatedContent, CATALOG_PUBLIC_VISIBILITY_QUERY, deriveApprovalStatus, applyCatalogStatusFilter } from './shared';
import { serviceTypeCreateSchema, serviceTypeUpdateSchema } from '@esparex/core';
import { CategoryQueryBuilder } from '@esparex/core';
import { ServiceTypeModel, findCategoryBySlug, findServiceTypeById, checkServiceTypeDependencies } from '@esparex/core';
import { CATALOG_APPROVAL_STATUS } from "@esparex/contracts";

export { getScreenSizes, getScreenSizeById, createScreenSize, updateScreenSize, toggleScreenSizeStatus, deleteScreenSize } from './screenSizeController';
// ── Generic CRUD Helpers ───────────────────────────────────────────────────
// Reference data CRUD now delegated to shared.ts generic handlers.

/* ==========================================================
   SERVICE TYPES
   ========================================================== */

/**
 * Get all service types (with optional category filter)
 */
export const getServiceTypes = async (req: Request, res: Response) => {
    const isAdminView = req.originalUrl.includes('/admin');
    const categoryId = req.query.categoryId as string;
    const status = req.query.status as string | undefined;

    let categoryObjectId: string | undefined = categoryId;
    if (!isAdminView && categoryId && categoryId !== 'all') {
        if (!mongoose.Types.ObjectId.isValid(categoryId)) {
            const cat = await findCategoryBySlug(categoryId);
            if (!cat) return sendEmptyPublicList(res);
            categoryObjectId = cat._id.toString();
        }
    }

    const adminQuery: QueryRecord = CategoryQueryBuilder.forPlural()
        .withFilters({ categoryIds: categoryId ? [categoryId] : null })
        .build();
    applyCatalogStatusFilter(adminQuery, status);

    const publicQuery: QueryRecord = {
        ...CATALOG_PUBLIC_VISIBILITY_QUERY,
        ...CategoryQueryBuilder.forPlural()
            .withFilters({ categoryIds: categoryObjectId ? [categoryObjectId] : null })
            .build()
    };

    const queryParams: QueryRecord = { ...(req.query as QueryRecord) };
    delete queryParams.status;
    delete queryParams.categoryId;
    delete queryParams.categoryIds;

    return handlePaginatedContent(req, res, ServiceTypeModel, {
        populate: isAdminView ? undefined : 'categoryIds',
        adminQuery,
        publicQuery,
        searchFields: ['name', 'canonicalName', 'aliases'],
        queryParams
    });
};

/**
 * Get single service type by ID
 */
export const getServiceTypeById = async (req: Request, res: Response) => {
    try {
        const isAdminView = req.originalUrl.includes('/admin');
        const serviceType = await findServiceTypeById(req.params.id as string);
        if (!serviceType) return sendCatalogError(req, res, 'Service type not found', 404);
        if (!isAdminView) {
            const typed = serviceType as { approvalStatus?: string; isActive?: boolean; isDeleted?: boolean; deletedAt?: Date | null };
            if (
                typed.approvalStatus !== CATALOG_APPROVAL_STATUS.APPROVED ||
                typed.isActive !== true ||
                typed.isDeleted === true ||
                typed.deletedAt
            ) {
                return sendCatalogError(req, res, 'Service type not found', 404);
            }
        }
        sendCatalogResource(res, 'ServiceType', serviceType);
    } catch (error) {
        sendCatalogError(req, res, error);
    }
};

/**
 * Create new service type
 */
export const createServiceType = async (req: Request, res: Response) => {
    return handleCatalogCreate(req, res, serviceTypeRepository, serviceTypeCreateSchema, {
        auditAction: 'SERVICE_TYPE_CREATE',
        preOp: (payload) => {
            payload.approvalStatus = deriveApprovalStatus({
                approvalStatus: payload.approvalStatus,
                isActive: payload.isActive as boolean | undefined,
                fallback: CATALOG_APPROVAL_STATUS.APPROVED,
            });
            return Promise.resolve(payload);
        },
        postOp: invalidateItemCatalogCache
    });
};

/**
 * Update existing service type
 */
export const updateServiceType = async (req: Request, res: Response) => {
    return handleCatalogUpdate(req, res, serviceTypeRepository, serviceTypeUpdateSchema, {
        auditAction: 'SERVICE_TYPE_UPDATE',
        preUpdate: (id, payload) => {
            payload.approvalStatus = deriveApprovalStatus({
                approvalStatus: payload.approvalStatus,
                isActive: payload.isActive as boolean | undefined,
                fallback: CATALOG_APPROVAL_STATUS.APPROVED,
            });
            return Promise.resolve(payload);
        },
        postOp: invalidateItemCatalogCache
    });
};

/**
 * Toggle service type active status
 */
export const toggleServiceTypeStatus = async (req: Request, res: Response) => {
    return handleCatalogToggleStatus(req, res, serviceTypeRepository, {
        auditAction: 'TOGGLE_SERVICE_TYPE_STATUS',
        postOp: invalidateItemCatalogCache
    });
};

/**
 * Delete service type (soft delete with dependency check)
 */
export const deleteServiceType = async (req: Request, res: Response) => {
    return handleCatalogDelete(req, res, serviceTypeRepository, checkServiceTypeDependencies, {
        auditAction: 'SERVICE_TYPE_DELETE',
        postOp: invalidateItemCatalogCache
    });
};
