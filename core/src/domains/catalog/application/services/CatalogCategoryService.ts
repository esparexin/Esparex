/**
 * CatalogCategoryService
 * DB operations for Category management.
 */
import mongoose from 'mongoose';
import { parseHexObjectId } from '../../../../utils/idUtils';
import Category from '../../../../models/Category';
import { CATALOG_STATUS, type CatalogStatusValue, type CategoryFilter } from '@esparex/contracts';
import { CatalogFacade } from '@esparex/shared';
import { delCache, clearCachePattern } from '../../../../utils/redisCache';

export { getCatalogEntityCounts } from './CatalogStatistics';
export { categoryParentExists, validateCategoryParentHierarchy } from './CategoryParentPolicy';
// Re-export the Category model so controllers can pass it to generic handler
// utilities (handlePaginatedContent, handleCatalogToggleStatus) without importing
// from models/ directly.
export { default as CategoryModel } from '../../../../models/Category';

const ACTIVE_CATEGORY_QUERY = {
    isActive: true,
    isDeleted: { $ne: true },
    status: CATALOG_STATUS.LIVE as CatalogStatusValue
};

const CACHE_TTL_MS = 60 * 1000;

let activeCategoryCache: { at: number; categories: Array<{ _id: unknown; slug?: string; name?: string }> } | null = null;

const getActiveCategories = async () => {
    const now = Date.now();
    if (activeCategoryCache && now - activeCategoryCache.at < CACHE_TTL_MS) {
        return activeCategoryCache.categories;
    }

    const categories = await Category.find(ACTIVE_CATEGORY_QUERY).select('_id slug name').lean();
    activeCategoryCache = { at: now, categories };
    return categories;
};

export const clearCategoryCanonicalCache = () => {
    activeCategoryCache = null;
    void Promise.all([
        delCache('catalog:counts:overview'),
        clearCachePattern('catalog:list:category:*'),
        clearCachePattern('catalog:categories:*'),
        clearCachePattern('catalog:counts:*'),
    ]).catch(() => {
        // Non-blocking catch for environments without active Redis connection
    });
};

/**
 * Resolves semantically equivalent active category IDs for **search/browse broadening only**.
 *
 * @description
 * Uses slug/name key-overlap (via CatalogFacade) to find all active categories that are
 * semantically equivalent to the given `categoryId`. This is intentionally broad — it is
 * designed to widen browse/search result sets (e.g. "Mobiles" also surfaces "Mobile Phones").
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * 🚫 PROHIBITED IN: Post Ad form, Edit Ad form, or any catalog dropdown query
 *    where the user has explicitly selected a specific category.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Using this function in form catalog queries causes cross-category data leakage:
 * brands, models, and spare parts from unrelated categories appear because two
 * categories share overlapping slug/name tokens.
 *
 * This is the documented root cause of the six-month recurring category-dependency
 * bug on the Post Ad page. Do NOT call this from `catalogSparePartController.ts`
 * or any catalog API handler that serves form dropdowns.
 *
 * ✅ PERMITTED IN: AdCreationService (duplicate ad detection), listing search/browse,
 *    search result relevance broadening, and any flow where semantic category
 *    expansion is explicitly intentional.
 *
 * @param categoryId - The source category ObjectId string.
 * @returns Array of ObjectId strings for semantically equivalent active categories.
 */
export const resolveEquivalentActiveCategoryIds = async (categoryId: string): Promise<string[]> => {
    if (!mongoose.Types.ObjectId.isValid(categoryId)) return [];

    const sourceCategory = await Category.findById(categoryId).select('_id slug name').lean<{ _id: unknown; slug?: string; name?: string }>();
    if (!sourceCategory) return [];

    const sourceKeys = CatalogFacade.category.normalize.categoryKeys(sourceCategory.slug, sourceCategory.name);
    if (sourceKeys.size === 0) return [String(sourceCategory._id)];

    const activeCategories = await getActiveCategories();
    const matches = activeCategories
        .filter((category) => CatalogFacade.category.normalize.keysOverlap(sourceKeys, CatalogFacade.category.normalize.categoryKeys(category.slug, category.name)))
        .map((category) => String(category._id));

    // Always keep the requested category id as a fallback contract guard.
    if (!matches.includes(String(sourceCategory._id))) {
        matches.push(String(sourceCategory._id));
    }

    return matches;
};

export type ResolvedCategoryHierarchy = {
    rootCategoryId: string | null;
    categoryIds: string[];
    matchedBy: 'id' | 'slug' | 'none';
};

/**
 * Resolves a category ID or slug and returns target category ID + all active child subcategory IDs.
 * Returns a rich metadata object (rootCategoryId, categoryIds, matchedBy).
 * Bounded Context: Keeps category hierarchy resolution inside CatalogCategoryService.
 */
export const resolveCategoryWithSubcategoryIds = async (
    categoryIdOrSlug?: string | null
): Promise<ResolvedCategoryHierarchy> => {
    if (!categoryIdOrSlug) {
        return { rootCategoryId: null, categoryIds: [], matchedBy: 'none' };
    }
    const normalizedInput = categoryIdOrSlug.trim();
    if (!normalizedInput) {
        return { rootCategoryId: null, categoryIds: [], matchedBy: 'none' };
    }

    let matchedBy: 'id' | 'slug' | 'none' = 'none';
    let targetCategory: { _id: mongoose.Types.ObjectId } | null = null;

    if (mongoose.Types.ObjectId.isValid(normalizedInput)) {
        targetCategory = await Category.findOne({
            _id: normalizedInput,
            isDeleted: { $ne: true },
            isActive: true,
        }).select('_id').lean();
        if (targetCategory) matchedBy = 'id';
    }

    if (!targetCategory) {
        const canonicalSlug = CatalogFacade.category.normalize.canonicalizeCategorySlug(normalizedInput);
        const searchSlug = (canonicalSlug || normalizedInput).toLowerCase();
        const rawSlug = normalizedInput.toLowerCase();
        targetCategory = await Category.findOne({
            isDeleted: { $ne: true },
            isActive: true,
            $or: [
                { slug: searchSlug },
                { slug: rawSlug },
                { aliases: searchSlug },
                { aliases: rawSlug },
                { synonyms: searchSlug },
                { synonyms: rawSlug },
                { canonicalName: searchSlug },
                { canonicalName: rawSlug }
            ]
        }).select('_id').lean();
        if (targetCategory) matchedBy = 'slug';
    }

    if (!targetCategory) {
        return { rootCategoryId: null, categoryIds: [], matchedBy: 'none' };
    }

    const targetIdStr = String(targetCategory._id);
    const ids = new Set<string>([targetIdStr]);

    const collectDescendantIds = async (parentIds: mongoose.Types.ObjectId[], depth = 0) => {
        if (parentIds.length === 0 || depth >= 5) return;
        const children = await Category.find({
            parentId: { $in: parentIds },
            isDeleted: { $ne: true },
            isActive: true,
        }).select('_id').lean();

        if (children.length === 0) return;
        const nextParentIds: mongoose.Types.ObjectId[] = [];
        children.forEach((child) => {
            if (child._id) {
                const childIdStr = String(child._id);
                if (!ids.has(childIdStr)) {
                    ids.add(childIdStr);
                    nextParentIds.push(child._id as mongoose.Types.ObjectId);
                }
            }
        });

        if (nextParentIds.length > 0) {
            await collectDescendantIds(nextParentIds, depth + 1);
        }
    };

    await collectDescendantIds([targetCategory._id]);

    return {
        rootCategoryId: targetIdStr,
        categoryIds: Array.from(ids),
        matchedBy,
    };
};

// ─── Category queries ─────────────────────────────────────────────────────────
export const findCategoryById = async (id: string | undefined, extraQuery: Record<string, unknown> = {}) => {
    if (!id) return null;
    return Category.findOne({ _id: id, ...extraQuery });
};

export const updateCategorySchemaById = async (id: string | undefined, filters: CategoryFilter[]) => {
    const categoryId = parseHexObjectId(id);
    if (!categoryId) return null;
    return Category.findByIdAndUpdate(categoryId, { $set: { filters } }, {
        returnDocument: 'after', runValidators: true,
    });
};
