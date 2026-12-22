import { sendCatalogResource } from '../../../utils/respond';
import { Request, Response } from 'express';
import slugify from 'slugify';
import { findCategoryById, validateCategoryParentHierarchy, updateCategorySchemaById, clearCategoryCanonicalCache } from '@esparex/core';
import { logAdminAction } from '../../../utils/adminLogger';
import { AppError } from '@esparex/core';
import { sendSuccessResponse } from "../../../utils/respond";
import type { ICategory } from '@esparex/core';
import { CatalogOrchestrator } from '@esparex/core';
import { categoryCreateSchema, categoryUpdateSchema, categorySchemaUpdateBodySchema } from '@esparex/core';
import { sendCatalogError, handleCatalogToggleStatus, deriveApprovalStatus, sendValidationError } from './shared';
import { categoryRepository } from './catalogPortRepositories';
import { CATALOG_APPROVAL_STATUS } from "@esparex/contracts";

export { getCategories, getCategoryCounts, getCategoryById, getCategorySchema } from './categoryQueries';
/**
 * Update category schema (filters)
 */
export const updateCategorySchema = async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const parsed = categorySchemaUpdateBodySchema.safeParse(req.body);
        if (!parsed.success) {
            sendValidationError(req, res, parsed.error);
            return;
        }
        const { filters } = parsed.data;

        const category = await updateCategorySchemaById(id, filters);

        if (!category) {
            return sendCatalogError(req, res, 'Category not found', 404);
        }

        await CatalogOrchestrator.invalidateCatalogCache({ categoryIds: [id] });
        clearCategoryCanonicalCache();
        await logAdminAction({ req, action: 'UPDATE_CATEGORY_SCHEMA', targetType: 'Category', targetId: category._id, metadata: { filters }});

        sendCatalogResource(res, 'Category', category, 'Category schema updated successfully');
    } catch (error) {
        sendCatalogError(req, res, error);
    }
};

/**
 * Create new category
 */
export const createCategory = async (req: Request, res: Response) => {
    try {
        const parsed = categoryCreateSchema.safeParse(req.body);
        if (!parsed.success) return sendValidationError(req, res, parsed.error);

        const payload = { ...parsed.data };
        payload.slug = slugify(payload.slug || payload.name, { lower: true, strict: true });

        if (!payload.slug) return sendCatalogError(req, res, 'Invalid category slug', 400);

        if (payload.parentId) {
            const isValidParent = await validateCategoryParentHierarchy(undefined, payload.parentId);
            if (!isValidParent) {
                return sendCatalogError(req, res, 'Invalid parent category or circular hierarchy detected', 400);
            }
        }

        const category = await CatalogOrchestrator.createCategory({
            ...payload,
            approvalStatus: deriveApprovalStatus({
                approvalStatus: (payload as Record<string, unknown>).approvalStatus,
                isActive: payload.isActive as boolean | undefined,
                fallback: CATALOG_APPROVAL_STATUS.APPROVED,
            }),
        } as Partial<ICategory>);

        clearCategoryCanonicalCache();
        sendCatalogResource(res, 'Category', category, 'Category created successfully');
    } catch (error) {
        sendCatalogError(req, res, error);
    }
};

/**
 * Update existing category
 */
export const updateCategory = async (req: Request, res: Response) => {
    try {
        const categoryId = req.params.id as string;

        // Strip immutable/internal fields that admin frontends might send
        const PROTECTED_FIELDS = ['id', '_id', '__v', 'isDeleted', 'deletedAt', 'updatedAt', 'createdAt'];
        const mutableBody = req.body as Record<string, unknown>;
        for (const field of PROTECTED_FIELDS) {
            delete mutableBody[field];
        }

        const oldCategory = await findCategoryById(categoryId);
        if (!oldCategory) return sendCatalogError(req, res, 'Category not found', 404);

        const parsed = categoryUpdateSchema.safeParse(req.body);
        if (!parsed.success) return sendValidationError(req, res, parsed.error);

        const payload = { ...parsed.data };
        if (payload.name || payload.slug) {
            payload.slug = slugify(payload.slug || payload.name!, { lower: true, strict: true });
        }

        if (payload.slug !== undefined && payload.slug.length === 0) {
            return sendCatalogError(req, res, 'Invalid category slug', 400);
        }

        if (payload.parentId) {
            const isValidParent = await validateCategoryParentHierarchy(categoryId, payload.parentId);
            if (!isValidParent) {
                return sendCatalogError(req, res, 'Invalid parent category or circular hierarchy detected', 400);
            }
        }

        const payloadWithStatus = payload.isActive !== undefined
            ? {
                ...payload,
                approvalStatus: deriveApprovalStatus({
                    approvalStatus: (payload as Record<string, unknown>).approvalStatus,
                    isActive: payload.isActive as boolean | undefined,
                    fallback: CATALOG_APPROVAL_STATUS.APPROVED,
                }),
            }
            : payload;

        const updatedCategory = await CatalogOrchestrator.updateCategory(categoryId, payloadWithStatus as Partial<ICategory>);
        if (!updatedCategory) return sendCatalogError(req, res, 'Category not found', 404);

        clearCategoryCanonicalCache();

        void logAdminAction({ req, action: 'CATEGORY_RENAME', targetType: 'Category', targetId: updatedCategory.id, metadata: {
            before: { name: oldCategory.name, slug: oldCategory.slug },
            after: { name: updatedCategory.name, slug: updatedCategory.slug }
        }});

        sendCatalogResource(res, 'Category', updatedCategory, 'Category updated successfully');
    } catch (error) {
        sendCatalogError(req, res, error);
    }
};

/**
 * Toggle category active status
 */
export const toggleCategoryStatus = async (req: Request, res: Response) => {
    return handleCatalogToggleStatus(req, res, categoryRepository, {
        auditAction: 'TOGGLE_CATEGORY_STATUS',
        postOp: (item) => {
            clearCategoryCanonicalCache();
            void CatalogOrchestrator.invalidateCatalogCache({ categoryIds: [String(item._id ?? item.id)] });
        }
    });
};

/**
 * Delete category (soft delete with dependency check)
 */
export const deleteCategory = async (req: Request, res: Response) => {
    const categoryId = req.params.id as string;

    try {
        const result = await CatalogOrchestrator.deleteCategoryOrchestrated(categoryId);
        clearCategoryCanonicalCache();
        void logAdminAction({ req, action: 'CATEGORY_DELETE', targetType: 'Category', targetId: categoryId, metadata: { alreadyDeleted: result.alreadyDeleted }});
        sendSuccessResponse(
            res,
            result,
            result.alreadyDeleted ? 'Category was already deleted' : 'Category and all dependent brands/models soft-deleted successfully'
        );
    } catch (e: unknown) {
        const err = e instanceof AppError ? e : null;
        if (err?.code === 'FORBIDDEN') {
            return sendCatalogError(req, res, err.message, 403);
        } else if (err?.code === 'CATEGORY_NOT_FOUND') {
            return sendCatalogError(req, res, err.message, 404);
        }
        return sendCatalogError(req, res, e);
    }
};
