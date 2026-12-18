import logger from '../../../../utils/logger';
import { isDuplicateKeyError } from '../../../../utils/errorHelpers';
import { CatalogUnitOfWorkPort, TransactionContext } from '../../ports/CatalogUnitOfWorkPort';
import { CatalogCachePort } from '../../ports/CatalogCachePort';
import { CategoryRepositoryPort } from '../../ports/CategoryRepositoryPort';
import { BrandRepositoryPort } from '../../ports/BrandRepositoryPort';
import { ModelRepositoryPort } from '../../ports/ModelRepositoryPort';
import { SparePartRepositoryPort } from '../../ports/SparePartRepositoryPort';
import { ScreenSizeRepositoryPort } from '../../ports/ScreenSizeRepositoryPort';

// isDuplicateKeyError imported from errorHelpers (SSOT)
const toUniqueCategoryIds = (
    categoryIds: readonly string[] | undefined,
    deletedCategoryId: string
): string[] => {
    if (!Array.isArray(categoryIds) || categoryIds.length === 0) return [];
    const deduped = new Set<string>();
    for (const categoryId of categoryIds) {
        const id = String(categoryId);
        if (id === deletedCategoryId) continue;
        deduped.add(id);
    }
    return Array.from(deduped);
};

/**
 * CatalogOrchestrator
 *
 * The Single Source of Truth (SSOT) for catalog domain orchestration.
 * Consolidates CRUD operations, cache management, and hierarchy integrity.
 */
export class CatalogCascadeOperations {
    constructor(
        protected readonly unitOfWork: CatalogUnitOfWorkPort,
        protected readonly cacheService: CatalogCachePort,
        protected readonly categoryRepository: CategoryRepositoryPort,
        protected readonly brandRepository: BrandRepositoryPort,
        protected readonly modelRepository: ModelRepositoryPort,
        protected readonly sparePartRepository: SparePartRepositoryPort,
        protected readonly screenSizeRepository: ScreenSizeRepositoryPort
    ) {}
    /**
     * Invalidate catalog caches, optionally scoped by category or brand
     */
    async invalidateCatalogCache(opts?: { categoryIds?: Array<string | { toString(): string }>, brandIds?: Array<string | { toString(): string }> }) {
        const cleanOpts = opts ? {
            categoryIds: opts.categoryIds ? opts.categoryIds.map(id => String(id)) : undefined,
            brandIds: opts.brandIds ? opts.brandIds.map(id => String(id)) : undefined
        } : undefined;
        await this.cacheService.invalidateCatalogCache(cleanOpts);
    }

    /**
     * Cascade Category soft-delete to Brands, Models, and deactivation of Parts
     */
    async cascadeCategoryDelete(categoryId: string, session?: TransactionContext) {
        const txSession = session || null;
        const brandIdsToDelete: string[] = [];

        // 1) Brands: detach deleted category when other categories exist; soft-delete only true orphans.
        const linkedBrands = await this.brandRepository.findByCategory(categoryId, txSession);

        for (const brand of linkedBrands) {
            const remainingCategoryIds = toUniqueCategoryIds(brand.categoryIds, categoryId);
            if (remainingCategoryIds.length === 0) {
                brandIdsToDelete.push(brand.id);
                continue;
            }

            try {
                await this.brandRepository.updateCategoryIds(brand.id, remainingCategoryIds, txSession);
            } catch (error) {
                // Keep uniqueness intact; if remap collides, safely archive this duplicate branch.
                if (isDuplicateKeyError(error)) {
                    brandIdsToDelete.push(brand.id);
                    continue;
                }
                throw error;
            }
        }

        if (brandIdsToDelete.length > 0) {
            await this.brandRepository.softDeleteMany(brandIdsToDelete, txSession);
        }

        // 2) Models: never delete by brand sweep unless brand is actually archived.
        //    Prefer detaching deleted category; soft-delete only if model becomes orphaned.
        const affectedModels = await this.modelRepository.findByCategoryOrBrands(categoryId, brandIdsToDelete, txSession);

        const modelIdsToDelete: string[] = [];
        const deletedBrandIdSet = new Set(brandIdsToDelete);

        for (const model of affectedModels) {
            if (model.brandId && deletedBrandIdSet.has(model.brandId)) {
                modelIdsToDelete.push(model.id);
                continue;
            }

            const remainingCategoryIds = toUniqueCategoryIds(model.categoryIds, categoryId);

            if (remainingCategoryIds.length === 0) {
                modelIdsToDelete.push(model.id);
                continue;
            }

            await this.modelRepository.updateCategoryIds(model.id, remainingCategoryIds, txSession);
        }

        if (modelIdsToDelete.length > 0) {
            await this.modelRepository.softDeleteMany(modelIdsToDelete, txSession);
        }

        // 3) SpareParts: detach category when possible; soft-delete only if no category remains
        //    or if parent brand is archived by this cascade.
        const affectedSpareParts = await this.sparePartRepository.findByCategoryOrBrands(categoryId, brandIdsToDelete, txSession);

        const sparePartIdsToDelete: string[] = [];
        for (const sparePart of affectedSpareParts) {
            if (sparePart.brandId && deletedBrandIdSet.has(sparePart.brandId)) {
                sparePartIdsToDelete.push(sparePart.id);
                continue;
            }

            const remainingCategoryIds = toUniqueCategoryIds(sparePart.categoryIds, categoryId);
            if (remainingCategoryIds.length === 0) {
                sparePartIdsToDelete.push(sparePart.id);
                continue;
            }

            await this.sparePartRepository.updateCategoryIds(sparePart.id, remainingCategoryIds, txSession);
        }

        if (sparePartIdsToDelete.length > 0) {
            await this.sparePartRepository.softDeleteMany(sparePartIdsToDelete, txSession);
        }

        // 4) ScreenSizes: singular category link; keep cascading delete.
        await this.screenSizeRepository.softDeleteByCriteria(
            { categoryId, brandIds: brandIdsToDelete },
            txSession
        );

        await this.invalidateCatalogCache({ categoryIds: [categoryId], brandIds: brandIdsToDelete });
        logger.info('Cascaded category delete completed', {
            categoryId,
            brandsArchived: brandIdsToDelete.length,
            modelsArchived: modelIdsToDelete.length,
            sparePartsArchived: sparePartIdsToDelete.length,
        });
    }

    /**
     * Cascade Brand soft-delete to Models and SpareParts
     */
    async cascadeBrandDelete(brandId: string, session?: TransactionContext) {
        const txSession = session || null;

        // Find all models associated with this brand
        const models = await this.modelRepository.findByBrandId(brandId, txSession);
        const modelIds = models.map((m) => m.id);

        // Soft-delete those Models
        const deletedModels = await this.modelRepository.softDeleteByBrandId(brandId, txSession);

        let deletedSpareParts = 0;
        // Soft-delete SpareParts linked to those models
        if (modelIds.length > 0) {
            const count1 = await this.sparePartRepository.softDeleteByModelIds(modelIds, txSession);
            deletedSpareParts += count1;
        }

        // Soft-delete SpareParts linked to the brand directly
        const count2 = await this.sparePartRepository.softDeleteByBrandId(brandId, txSession);
        deletedSpareParts += count2;

        await this.invalidateCatalogCache({ brandIds: [brandId] });
        logger.info(`Cascaded soft-delete for brand: ${brandId}`);

        return {
            deletedModels,
            deletedSpareParts
        };
    }

    /**
     * Create Category with cache invalidation
     */
}
