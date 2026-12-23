import { sendCatalogResource } from '../../../utils/respond';
import { getObjectIdParam } from '../../../utils/requestParams';
import { Request, Response } from 'express';
import slugify from 'slugify';
import { findSparePartById, checkSparePartDependencies } from '@esparex/core';
import { sendCatalogError, handleCatalogCreate, handleCatalogUpdate, handleCatalogToggleStatus, handleCatalogDelete, getAdminActorId, deriveApprovalStatus } from './shared';
import { sparePartRepository } from './catalogPortRepositories';
import { invalidateItemCatalogCache } from './shared';
import { validateSparePartRelations } from '@esparex/core';
import { sparePartCreateSchema, sparePartUpdateSchema } from '@esparex/core';
import { CategoryQueryBuilder } from '@esparex/core';
import { LISTING_TYPE } from "@esparex/contracts";
import { CATALOG_APPROVAL_STATUS } from "@esparex/contracts";
import { toOptionalString, toStringArray } from './inputCoercion';
import { getSparePartsAdmin, getSparePartsPublic } from './sparePartSearch';

/**
 * Get all spare parts (routes to public or admin handler)
 */
export const getSpareParts = async (req: Request, res: Response) => {
    const isAdminView = req.originalUrl.includes('/admin');
    return isAdminView ? getSparePartsAdmin(req, res) : getSparePartsPublic(req, res);
};

/**
 * Create new spare part (admin only)
 */
export const createSparePart = async (req: Request, res: Response) => {
    return handleCatalogCreate(req, res, sparePartRepository, sparePartCreateSchema, {
        auditAction: 'SPARE_PART_CREATE',
        slugifyName: true,
        preOp: async (payload) => {
            const categoryIds = toStringArray(payload.categoryIds);
            const validatedCategoryIds = CategoryQueryBuilder.forPlural().withFilters({ categoryIds: categoryIds ?? null }).getRawIds();
            const brandId = toOptionalString(payload.brandId);
            const modelId = toOptionalString(payload.modelId);
            if (categoryIds) payload.categoryIds = categoryIds;
            if (brandId) payload.brandId = brandId;
            if (modelId) payload.modelId = modelId;
            const relation = await validateSparePartRelations({ categoryIds: validatedCategoryIds, brandId, modelId });
            if (!relation.ok) throw new Error(relation.reason || 'Invalid relation');

            payload.createdBy = getAdminActorId(req);
            const listingType = toStringArray(payload.listingType);
            payload.listingType = listingType?.length ? listingType : [LISTING_TYPE.SPARE_PART];
            payload.usageCount = 0;
            payload.approvalStatus = deriveApprovalStatus({
                approvalStatus: payload.approvalStatus,
                isActive: payload.isActive as boolean | undefined,
                fallback: CATALOG_APPROVAL_STATUS.APPROVED,
            });

            return payload;
        },
        postOp: invalidateItemCatalogCache
    });
};

/**
 * Update existing spare part
 */
export const updateSparePart = async (req: Request, res: Response) => {
    return handleCatalogUpdate(req, res, sparePartRepository, sparePartUpdateSchema, {
        auditAction: 'SPARE_PART_UPDATE',
        preUpdate: async (id, payload, existingPart) => {
            if (payload.name) payload.slug = slugify(payload.name as string, { lower: true, strict: true });

            // Use renamed categoryIds from and to payload
            const typedPart = existingPart as { categoryIds?: unknown[]; brandId?: unknown; modelId?: unknown };
            const nextCategories = toStringArray(payload.categoryIds) ?? toStringArray(typedPart.categoryIds) ?? [];
            const nextBrandId = toOptionalString(payload.brandId) ?? toOptionalString(typedPart.brandId);
            const nextModelId = toOptionalString(payload.modelId) ?? toOptionalString(typedPart.modelId);
            if (payload.categoryIds !== undefined) payload.categoryIds = nextCategories;
            if (payload.brandId !== undefined && nextBrandId) payload.brandId = nextBrandId;
            if (payload.modelId !== undefined && nextModelId) payload.modelId = nextModelId;
            const relation = await validateSparePartRelations({
                categoryIds: nextCategories,
                brandId: nextBrandId,
                modelId: nextModelId
            });
            if (!relation.ok) throw new Error(relation.reason || 'Invalid relation');

            payload.approvalStatus = deriveApprovalStatus({
                approvalStatus: payload.approvalStatus ?? (existingPart as { approvalStatus?: unknown }).approvalStatus,
                isActive: (payload.isActive ?? (existingPart as { isActive?: boolean }).isActive) as boolean | undefined,
                fallback: CATALOG_APPROVAL_STATUS.APPROVED,
            });

            return payload;
        },
        postOp: invalidateItemCatalogCache
    });
};

/**
 * Toggle spare part status
 */
export const toggleSparePartStatus = async (req: Request, res: Response) => {
    return handleCatalogToggleStatus(req, res, sparePartRepository, {
        auditAction: 'TOGGLE_SPARE_PART_STATUS',
        postOp: invalidateItemCatalogCache
    });
};

/**
 * Delete spare part (soft delete with dependency check)
 */
export const deleteSparePart = async (req: Request, res: Response) => {
    return handleCatalogDelete(req, res, sparePartRepository, checkSparePartDependencies, {
        auditAction: 'SPARE_PART_DELETE',
        postOp: invalidateItemCatalogCache
    });
};

/**
 * Get single spare part by ID
 */
export const getSparePartById = async (req: Request, res: Response) => {
    try {
        const isAdminView = req.originalUrl.includes('/admin');
        const id = getObjectIdParam(req, res);
        if (!id) return;
        const sparePart = await findSparePartById(id);
        if (!sparePart) return sendCatalogError(req, res, 'Spare part not found', 404);
        if (!isAdminView) {
            const typed = sparePart as { approvalStatus?: string; isActive?: boolean; isDeleted?: boolean; deletedAt?: Date | null };
            if (
                typed.approvalStatus !== CATALOG_APPROVAL_STATUS.APPROVED ||
                typed.isActive !== true ||
                typed.isDeleted === true ||
                typed.deletedAt
            ) {
                return sendCatalogError(req, res, 'Spare part not found', 404);
            }
        }
        sendCatalogResource(res, 'SparePart', sparePart);
    } catch (error) {
        sendCatalogError(req, res, error);
    }
};
