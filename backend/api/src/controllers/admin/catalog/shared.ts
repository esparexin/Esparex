import { Types } from 'mongoose';
import { sendSuccessResponse } from "../../../utils/respond";
import { sendCatalogError } from "../../../utils/errorResponse";
import { ACTIVE_CATEGORY_QUERY, CATALOG_PUBLIC_VISIBILITY_QUERY, getActiveCategoryIds, validateActiveCategories, deriveApprovalStatus } from '@esparex/core';
import { handlePaginatedContent } from "../../../utils/content-handler";
import { CatalogOrchestrator } from '@esparex/core';
import { clearCategoryCanonicalCache } from '@esparex/core';

export { handleCatalogCreate, handleCatalogUpdate } from './catalogCrud';
export { handleCatalogToggleStatus, handleCatalogDelete, handleCatalogReview } from './catalogLifecycle';
export { type QueryRecord, applyCatalogStatusFilter, getAdminActorId, sendValidationError, sendEmptyPublicList } from './catalogRequestHelpers';
export {
    sendCatalogError,
    sendSuccessResponse,
    handlePaginatedContent,
    ACTIVE_CATEGORY_QUERY,
    CATALOG_PUBLIC_VISIBILITY_QUERY,
    getActiveCategoryIds,
    validateActiveCategories,
    deriveApprovalStatus
};

export interface CatalogCacheInvalidationItem {
    categoryIds?: Array<string | Types.ObjectId>;
    categoryId?: string | Types.ObjectId;
    brandId?: string | Types.ObjectId;
}

export const invalidateItemCatalogCache = (item: CatalogCacheInvalidationItem) => {
    const categoryIds = (item.categoryIds as string[] | undefined) || (item.categoryId ? [String(item.categoryId)] : []);
    const brandIds = item.brandId ? [String(item.brandId)] : [];
    clearCategoryCanonicalCache();
    void CatalogOrchestrator.invalidateCatalogCache({
        categoryIds,
        brandIds
    });
};
