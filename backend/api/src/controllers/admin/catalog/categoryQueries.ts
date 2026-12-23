import { sendCatalogResource } from '../../../utils/respond';
import { getObjectIdParam } from '../../../utils/requestParams';
import { Request, Response } from 'express';
import { handlePaginatedContent } from "../../../utils/content-handler";
import { CategoryModel, getCatalogEntityCounts, findCategoryById } from '@esparex/core';
import { sendSuccessResponse } from "../../../utils/respond";
import { sendCatalogError, QueryRecord, ACTIVE_CATEGORY_QUERY, applyCatalogStatusFilter } from './shared';
import { getCache, setCache, CACHE_TTLS } from '@esparex/core';

// ── Generic CRUD Helpers ───────────────────────────────────────────────────
// Category operations delegated to shared.ts or CatalogOrchestrator.

/**
 * Get all categories (public paginated)
 */
export const getCategories = async (req: Request, res: Response) => {
    const queryParams: QueryRecord = { ...(req.query as QueryRecord) };
    const rawStatus = Array.isArray(req.query.status) ? req.query.status[0] : req.query.status;
    delete queryParams.status;
    const adminQuery: QueryRecord = {};
    applyCatalogStatusFilter(adminQuery, rawStatus);

    return handlePaginatedContent(req, res, CategoryModel, {
        searchFields: ['name', 'slug'],
        defaultSort: { name: 1 },
        publicQuery: { ...ACTIVE_CATEGORY_QUERY },
        adminQuery,
        queryParams
    });
};

/**
 * Get counts of all catalog entities
 */
export const getCategoryCounts = async (req: Request, res: Response) => {
    try {
        const CACHE_KEY = 'catalog:counts:overview';
        const cached = await getCache<Record<string, number>>(CACHE_KEY);
        if (cached) {
            sendSuccessResponse(res, cached);
            return;
        }

        const counts = await getCatalogEntityCounts();

        // Cache for 1 hour — catalog counts change infrequently
        await setCache(CACHE_KEY, counts, CACHE_TTLS.CATEGORIES);
        sendSuccessResponse(res, counts);
    } catch (error) {
        sendCatalogError(req, res, error);
    }
};

/**
 * Get single category by ID
 */
export const getCategoryById = async (req: Request, res: Response) => {
    try {
        const isAdminView = req.originalUrl.includes('/admin');
        const id = getObjectIdParam(req, res);
        if (!id) return;
        const category = await findCategoryById(id, isAdminView ? {} : ACTIVE_CATEGORY_QUERY);
        if (!category) {
            return sendCatalogError(req, res, 'Category not found', 404);
        }
        sendCatalogResource(res, 'Category', category);
    } catch (error) {
        sendCatalogError(req, res, error);
    }
};

/**
 * Get category schema with merged filters (hardcoded + database)
 */
export const getCategorySchema = async (req: Request, res: Response) => {
    try {
        const id = getObjectIdParam(req, res);
        if (!id) return;
        const isAdminView = req.originalUrl.includes('/admin');
        const category = await findCategoryById(id, isAdminView ? {} : ACTIVE_CATEGORY_QUERY);
        if (!category) {
            return sendCatalogError(req, res, 'Category not found', 404);
        }

        const mergedFilters = category.filters || [];

        sendSuccessResponse(res, {
            categoryId: category.id,
            categoryName: category.name,
            filters: mergedFilters
        });
    } catch (error) {
        sendCatalogError(req, res, error);
    }
};
