/**
 * CatalogReferenceService
 * DB operations for ServiceType and ScreenSize reference entities.
 * Re-exports the Mongoose model instances for generic handler calls.
 */

import ServiceTypeModelImport from '../../../../models/ServiceType';
import ScreenSizeModelImport from '../../../../models/ScreenSize';
import CategoryModel from '../../../../models/Category';
import BrandModel from '../../../../models/Brand';
import { getListingRepository } from '../../../../composition/listings';
import { CATALOG_APPROVAL_STATUS, LISTING_STATUS, type AdStatusValue } from '@esparex/contracts';
import { ACTIVE_CATEGORY_QUERY } from './CatalogValidationService';
import { normalizeSlug } from '../../../../utils/stringUtils';
// Re-export model instances for generic handler calls in the controller layer
export const ServiceTypeModel: typeof ServiceTypeModelImport = ServiceTypeModelImport;
export const ScreenSizeModel: typeof ScreenSizeModelImport = ScreenSizeModelImport;

// ─── Category slug resolution ─────────────────────────────────────────────────

/** Resolve a category by slug — no active filter (admin view). */
export const findCategoryBySlug = async (slug: string) => {
    const safe = normalizeSlug(slug);
    if (!safe) return null;
    return CategoryModel.findOne({ slug: { $eq: safe } });
};

/** Resolve a category by slug — with active filter (public view). */
export const findActiveCategoryBySlug = async (slug: string) => {
    const safe = normalizeSlug(slug);
    if (!safe) return null;
    return CategoryModel.findOne({ slug: { $eq: safe }, ...ACTIVE_CATEGORY_QUERY });
};

// ─── Service type queries ─────────────────────────────────────────────────────

export const findServiceTypeById = async (id: string | undefined) => {
    if (!id) return null;
    return ServiceTypeModelImport.findById(id).populate('categoryIds');
};

// ─── Service type dependency checks ──────────────────────────────────────────

/**
 * Check whether any live ads reference the given service type.
 * Used as the checkDependencies callback in handleCatalogDelete.
 */
export const checkServiceTypeDependencies = async (id: string) => {
    const item = await ServiceTypeModelImport.findById(id);
    if (!item) return { count: 0, details: {} };

    const inUseCount = await getListingRepository().count({
        status: LISTING_STATUS.LIVE as AdStatusValue,
        $or: [
            { serviceTypeIds: item._id },
            { serviceTypes: item.name }
        ]
    });
    return { count: inUseCount, details: { services: inUseCount } };
};

// ─── Screen size queries ──────────────────────────────────────────────────────

export const findScreenSizeById = async (id: string | undefined) => {
    if (!id) return null;
    return ScreenSizeModelImport.findById(id).populate('categoryId');
};

// ─── Active brand IDs for screen sizes ───────────────────────────────────────

/** Return active brand documents for the screen sizes public view. */
export const getActiveBrandsForScreenSizes = async (activeCategoryIds: string[]) =>
    BrandModel.find({
        isActive: true,
        isDeleted: { $ne: true },
        deletedAt: null,
        approvalStatus: CATALOG_APPROVAL_STATUS.APPROVED,
        categoryIds: { $in: activeCategoryIds }
    }).select('_id').lean();
