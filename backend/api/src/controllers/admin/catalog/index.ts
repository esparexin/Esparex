/**
 * Catalog Controllers - Re-export Index
 * 
 * This index file maintains backward compatibility by re-exporting all functions
 * from the split catalog controllers. Routes can continue importing from this
 * single point of entry while functions are organized into focused controllers.
 */

// Export all category functions
export {
    getCategories,
    getCategoryCounts,
    getCategoryById,
    getCategorySchema,
    updateCategorySchema,
    createCategory,
    updateCategory,
    toggleCategoryStatus,
    deleteCategory
} from './catalogCategoryController';

// Export all brand functions
export {
    getBrands,
    getBrandById,
    getBrandBySlug,
    createBrand,
    updateBrand,
    toggleBrandStatus,
    deleteBrand,
    approveBrand,
    rejectBrand,
} from './adminBrandController';

// Export all model functions
export {
    getModels,
    getModelById,
    getModelBySlug,
    createModel,
    updateModel,
    deleteModel,
    approveModel,
    rejectModel,
    toggleModelStatus
} from './adminModelController';

// Export all spare parts functions
export {
    getSpareParts,
    createSparePart,
    updateSparePart,
    deleteSparePart,
    toggleSparePartStatus,
    getSparePartById
} from './catalogSparePartController';

// Export all reference (services + screen sizes) functions
export {
    getServiceTypes,
    getServiceTypeById,
    createServiceType,
    updateServiceType,
    toggleServiceTypeStatus,
    deleteServiceType,
    getScreenSizes,
    getScreenSizeById,
    createScreenSize,
    updateScreenSize,
    toggleScreenSizeStatus,
    deleteScreenSize
} from './catalogReferenceController';

// Export shared utilities
export { sendCatalogError } from './shared';
export { hasAdminAccess, getAdminActorId, type CatalogRequest, type QueryRecord } from './catalogRequestHelpers';
