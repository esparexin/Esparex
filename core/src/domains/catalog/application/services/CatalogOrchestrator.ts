import type { Category } from '../../ports/CategoryRepositoryPort';
import type { Brand } from '../../ports/BrandRepositoryPort';
import logger from '../../../../utils/logger';
import { AppError } from '../../../../shared-kernel/errors/AppError';
import { TransactionContext } from '../../ports/CatalogUnitOfWorkPort';
import { CategoryRepositoryPort } from '../../ports/CategoryRepositoryPort';
import { CatalogCascadeOperations } from './CatalogCascadeOperations';

// @todo ARCH-118: Transitional types until all consumers are migrated to strict domain models.
export type CategoryResult = Category & Record<string, unknown>;

export type BrandResult = Brand & Record<string, unknown>;

export class CatalogOrchestratorImpl extends CatalogCascadeOperations {
    async createCategory(data: Parameters<CategoryRepositoryPort['create']>[0]): Promise<CategoryResult> {
        const result = await this.categoryRepository.create(data);
        await this.invalidateCatalogCache({ categoryIds: [result.id] });
        return result as CategoryResult;
    }

    /**
     * Update Category with cache invalidation
     */
    async updateCategory(id: string, data: Parameters<CategoryRepositoryPort['update']>[1]): Promise<CategoryResult | null> {
        const result = await this.categoryRepository.update(id, data);
        if (result) await this.invalidateCatalogCache({ categoryIds: [id] });
        return result as CategoryResult;
    }

    /**
     * Resolve all CategoryIDs from a BrandID
     */
    async resolveCategoryIdsFromBrand(brandId: string): Promise<string[]> {
        const brand = await this.brandRepository.findById(brandId);
        if (!brand || !brand.categoryIds) return [];
        return brand.categoryIds.map(id => String(id));
    }

    /**
     * Resolve a deterministic primary CategoryID from a BrandID.
     */
    async resolvePrimaryCategoryIdFromBrand(brandId: string): Promise<string | null> {
        const ids = await this.resolveCategoryIdsFromBrand(brandId);
        return ids.length > 0 ? (ids[0] ?? null) : null;
    }

    /**
     * Detach SpareParts from a specific Model
     */
    async detachSparePartsFromModel(modelId: string, session?: TransactionContext) {
        await this.sparePartRepository.clearModelReferences(modelId, session);

        logger.info(`Detached spare parts from model: ${modelId}`);
    }

    async deleteCategoryOrchestrated(categoryId: string): Promise<{ id: string; alreadyDeleted: boolean }> {
        const existingCategory = await this.categoryRepository.findById(categoryId, true);
        if (!existingCategory) {
            throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
        }

        if (existingCategory.isDeleted) {
            await this.invalidateCatalogCache({ categoryIds: [categoryId] });
            return { id: categoryId, alreadyDeleted: true };
        }

        return this.unitOfWork.executeTransaction(async (txSession) => {
            await this.categoryRepository.softDelete(categoryId, txSession);
            await this.cascadeCategoryDelete(categoryId, txSession ?? undefined);
            await this.invalidateCatalogCache({ categoryIds: [categoryId] });

            return { id: categoryId, alreadyDeleted: false };
        });
    }

    async deleteBrandOrchestrated(brandId: string) {
        const existingBrand = await this.brandRepository.findById(brandId, true);
        if (!existingBrand || existingBrand.isDeleted) {
            return { brandId, deletedModels: 0, deletedSpareParts: 0, alreadyDeleted: true };
        }

        const { checkBrandDependencies } = require('./CatalogBrandModelService');
        const deps = await checkBrandDependencies(brandId);
        if (deps.count > 0) {
            throw new AppError('Brand cannot be deleted because dependencies exist', 409, 'DEPENDENCIES_EXIST', deps.details);
        }

        return this.unitOfWork.executeTransaction(async (txSession) => {
            const brand = txSession
                ? await this.brandRepository.softDelete(brandId, txSession)
                : await this.brandRepository.softDelete(brandId);

            if (!brand) return { deletedModels: 0, deletedSpareParts: 0, brand: null };
            const cascadeRes = await this.cascadeBrandDelete(brandId, txSession ?? undefined);
            return { brandId, deletedModels: cascadeRes.deletedModels, deletedSpareParts: cascadeRes.deletedSpareParts, alreadyDeleted: false };
        });
    }
}

let serviceInstance: CatalogOrchestratorImpl | null = null;

export function initializeCatalogOrchestrator(instance: CatalogOrchestratorImpl) {
    serviceInstance = instance;
}

function getServiceInstance(): CatalogOrchestratorImpl {
    if (!serviceInstance) {
        const { MongoCatalogUnitOfWorkAdapter } = require('../../adapters/outbound/database/MongoCatalogUnitOfWorkAdapter');
        const { RedisCatalogCacheAdapter } = require('../../adapters/outbound/database/RedisCatalogCacheAdapter');
        const { MongoCategoryRepositoryAdapter } = require('../../adapters/outbound/database/MongoCategoryRepositoryAdapter');
        const { MongoBrandRepositoryAdapter } = require('../../adapters/outbound/database/MongoBrandRepositoryAdapter');
        const { MongoModelRepositoryAdapter } = require('../../adapters/outbound/database/MongoModelRepositoryAdapter');
        const { MongoSparePartRepositoryAdapter } = require('../../adapters/outbound/database/MongoSparePartRepositoryAdapter');

        const { MongoScreenSizeRepositoryAdapter } = require('../../adapters/outbound/database/MongoScreenSizeRepositoryAdapter');

        serviceInstance = new CatalogOrchestratorImpl(
            new MongoCatalogUnitOfWorkAdapter(),
            new RedisCatalogCacheAdapter(),
            new MongoCategoryRepositoryAdapter(),
            new MongoBrandRepositoryAdapter(),
            new MongoModelRepositoryAdapter(),
            new MongoSparePartRepositoryAdapter(),
            new MongoScreenSizeRepositoryAdapter()
        );
    }
    return serviceInstance;
}

export class CatalogOrchestrator {
    private static get instance() { return getServiceInstance(); }

    static async invalidateCatalogCache(opts?: { categoryIds?: Array<string | { toString(): string }>, brandIds?: Array<string | { toString(): string }> }) {
        return this.instance.invalidateCatalogCache(opts);
    }
    static async cascadeCategoryDelete(categoryId: string, session?: TransactionContext) {
        return this.instance.cascadeCategoryDelete(categoryId, session);
    }
    static async cascadeBrandDelete(brandId: string, session?: TransactionContext) {
        return this.instance.cascadeBrandDelete(brandId, session);
    }
    static async createCategory(data: Parameters<CategoryRepositoryPort['create']>[0]): Promise<CategoryResult> {
        return this.instance.createCategory(data);
    }
    static async updateCategory(id: string, data: Parameters<CategoryRepositoryPort['update']>[1]): Promise<CategoryResult | null> {
        return this.instance.updateCategory(id, data);
    }
    static async resolveCategoryIdsFromBrand(brandId: string): Promise<string[]> {
        return this.instance.resolveCategoryIdsFromBrand(brandId);
    }
    static async resolvePrimaryCategoryIdFromBrand(brandId: string): Promise<string | null> {
        return this.instance.resolvePrimaryCategoryIdFromBrand(brandId);
    }
    static async detachSparePartsFromModel(modelId: string, session?: TransactionContext) {
        return this.instance.detachSparePartsFromModel(modelId, session);
    }
    static async deleteCategoryOrchestrated(categoryId: string) {
        return this.instance.deleteCategoryOrchestrated(categoryId);
    }
    static async deleteBrandOrchestrated(brandId: string) {
        return this.instance.deleteBrandOrchestrated(brandId);
    }
}

export default CatalogOrchestrator;
