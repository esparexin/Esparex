import { CATALOG_APPROVAL_STATUS } from '@esparex/contracts';
import { CatalogFacade } from '@esparex/shared';
import { validateObjectIdOrThrow } from '../../../../utils/idUtils';
import { CategoryRepositoryPort } from '../../ports/CategoryRepositoryPort';
import { BrandRepositoryPort } from '../../ports/BrandRepositoryPort';
import { ModelRepositoryPort } from '../../ports/ModelRepositoryPort';
import { SparePartRepositoryPort } from '../../ports/SparePartRepositoryPort';
import { ListingTypeValue } from '@esparex/contracts';
import type { SparePartRelationPayload, ScreenSizeRelationPayload } from '@esparex/contracts';
import { type CategoryValidationResult, type ValidationResult } from './catalogValidationServiceTypes';

export class CatalogValidationService {
    constructor(
        private readonly categoryRepository: CategoryRepositoryPort,
        private readonly brandRepository: BrandRepositoryPort,
        private readonly modelRepository: ModelRepositoryPort,
        private readonly sparePartRepository: SparePartRepositoryPort
    ) {}

    public static validateCatalogInput(options: {
        name: string;
        requestType: 'brand' | 'model';
    }): { ok: boolean; reason?: string } {
        if (options.requestType === 'brand') {
            return CatalogFacade.brand.validate.validateBrandName(options.name);
        } else if (options.requestType === 'model') {
            return CatalogFacade.model.validate.validateModelName(options.name);
        }
        return { ok: false, reason: 'Invalid catalog request type' };
    }

    async getActiveCategoryIds(requestedCategoryIds?: string[]): Promise<string[]> {
        const activeIds = await this.categoryRepository.resolveActiveCategoryIds(requestedCategoryIds);
        return [...activeIds];
    }

    async validateActiveCategories(categoryIds: string[]): Promise<CategoryValidationResult> {
        const unique = Array.from(new Set(categoryIds));
        const activeIds = await this.categoryRepository.resolveActiveCategoryIds(unique);
        const activeSet = new Set(activeIds);
        const invalidCategoryIds = unique.filter((id) => !activeSet.has(id));
        return { ok: invalidCategoryIds.length === 0, invalidCategoryIds };
    }

    async validateBrandBelongsToCategory(
        brandId: string,
        categoryId: string,
    ): Promise<ValidationResult> {
        validateObjectIdOrThrow('brandId', brandId);
        validateObjectIdOrThrow('categoryId', categoryId);

        const brand = await this.brandRepository.findById(brandId);
        const isBrandActive = brand && brand.isActive && !brand.isDeleted &&
            (brand.approvalStatus === CATALOG_APPROVAL_STATUS.APPROVED || brand.approvalStatus === CATALOG_APPROVAL_STATUS.PENDING);

        if (!isBrandActive || !brand.categoryIds.includes(categoryId)) {
            return { ok: false, reason: 'Brand is invalid, inactive, or does not belong to the specified category.' };
        }
        return { ok: true };
    }

    async validateBrandIsActive(brandId: string): Promise<ValidationResult> {
        validateObjectIdOrThrow('brandId', brandId);
        const brand = await this.brandRepository.findById(brandId);
        const isBrandActive = brand && brand.isActive && !brand.isDeleted &&
            (brand.approvalStatus === CATALOG_APPROVAL_STATUS.APPROVED || brand.approvalStatus === CATALOG_APPROVAL_STATUS.PENDING);
        if (!isBrandActive) {
            return { ok: false, reason: 'brandId refers to an invalid or inactive brand.' };
        }
        return { ok: true };
    }

    async validateCategoryIsActive(categoryId: string): Promise<ValidationResult> {
        try {
            validateObjectIdOrThrow('categoryId', categoryId);
        } catch {
            return { ok: false, reason: 'categoryId is not a valid ObjectId.' };
        }
        const category = await this.categoryRepository.findById(categoryId);
        const isCategoryActive = category && category.isActive && !category.isDeleted &&
            category.configuration.approvalStatus === CATALOG_APPROVAL_STATUS.APPROVED;
        return isCategoryActive
            ? { ok: true }
            : { ok: false, reason: 'categoryId refers to an invalid or inactive category.' };
    }

    async validateModelBelongsToBrand(
        modelId: string,
        brandId?: string,
        categoryId?: string,
    ): Promise<ValidationResult> {
        validateObjectIdOrThrow('modelId', modelId);
        if (brandId) validateObjectIdOrThrow('brandId', brandId);

        const model = await this.modelRepository.findById(modelId);

        const isModelActive = model && model.isActive && !model.isDeleted &&
            (model.approvalStatus === CATALOG_APPROVAL_STATUS.APPROVED || model.approvalStatus === CATALOG_APPROVAL_STATUS.PENDING);

        if (!isModelActive) {
            return { ok: false, reason: 'modelId refers to an invalid or inactive model.' };
        }

        if (categoryId && !model.categoryIds.includes(categoryId)) {
            return { ok: false, reason: 'Model does not belong to the selected category.' };
        }

        if (brandId && model.brandId !== brandId) {
            return { ok: false, reason: 'modelId does not belong to the specified brandId.' };
        }

        return { ok: true };
    }

    async validateAdCategoryCapability(categoryId: string): Promise<ValidationResult> {
        validateObjectIdOrThrow('categoryId', categoryId);
        const category = await this.categoryRepository.findById(categoryId);
        const isCategoryActive = category && category.isActive && !category.isDeleted &&
            category.configuration.approvalStatus === CATALOG_APPROVAL_STATUS.APPROVED;
        if (!isCategoryActive || !category.configuration.listingTypes.includes('ad')) {
            return { ok: false, reason: 'This category does not support advertisements.' };
        }
        return { ok: true };
    }

    async validateServiceCategoryCapability(categoryId: string): Promise<ValidationResult> {
        validateObjectIdOrThrow('categoryId', categoryId);
        const category = await this.categoryRepository.findById(categoryId);
        const isCategoryActive = category && category.isActive && !category.isDeleted &&
            category.configuration.approvalStatus === CATALOG_APPROVAL_STATUS.APPROVED;
        if (!isCategoryActive || !category.configuration.listingTypes.includes('service')) {
            return { ok: false, reason: 'This category does not support service listings.' };
        }
        return { ok: true };
    }

    async validateListingCategoryCapability(
        categoryId: string,
        listingType: string
    ): Promise<ValidationResult> {
        validateObjectIdOrThrow('categoryId', categoryId);
        const type = listingType.toLowerCase().trim() as ListingTypeValue;

        const category = await this.categoryRepository.findById(categoryId);
        const isCategoryActive = category && category.isActive && !category.isDeleted &&
            category.configuration.approvalStatus === CATALOG_APPROVAL_STATUS.APPROVED;

        if (!isCategoryActive || !category.configuration.listingTypes.includes(type)) {
            return {
                ok: false,
                reason: `This category does not support ${type} listings.`
            };
        }
        return { ok: true };
    }

    async getCategorySelectionMode(categoryId: unknown): Promise<'single' | 'multi'> {
        if (typeof categoryId !== 'string') {
            return 'multi';
        }
        const category = await this.categoryRepository.findById(categoryId);
        return category?.configuration.serviceSelectionMode ?? 'multi';
    }

    async validateSparePartRelations(
        payload: SparePartRelationPayload,
    ): Promise<ValidationResult> {
        const { categoryIds, brandId, modelId } = payload;

        if (!categoryIds || categoryIds.length === 0) {
            return { ok: false, reason: 'At least one category is required.' };
        }

        try {
            categoryIds.forEach(id => validateObjectIdOrThrow('categoryIds', id));
            if (brandId) validateObjectIdOrThrow('brandId', brandId);
            if (modelId) validateObjectIdOrThrow('modelId', modelId);
        } catch (error) {
            return { ok: false, reason: error instanceof Error ? error.message : 'Invalid ObjectId format' };
        }

        for (const id of categoryIds) {
            const category = await this.categoryRepository.findById(id);
            if (!category || !category.configuration.listingTypes.includes('spare_part')) {
                return { ok: false, reason: 'One or more categories do not support spare parts.' };
            }
        }

        const { ok: categoriesOk, invalidCategoryIds } = await this.validateActiveCategories(categoryIds);
        if (!categoriesOk) {
            return { ok: false, reason: `Invalid or inactive categories: ${invalidCategoryIds.join(', ')}` };
        }

        if (brandId) {
            const brand = await this.brandRepository.findById(brandId);
            const isBrandActive = brand && brand.isActive && !brand.isDeleted &&
                (brand.approvalStatus === CATALOG_APPROVAL_STATUS.APPROVED || brand.approvalStatus === CATALOG_APPROVAL_STATUS.PENDING);
            const belongsToCategory = brand && brand.categoryIds.some(catId => categoryIds.includes(catId));
            if (!isBrandActive || !belongsToCategory) {
                return { ok: false, reason: 'brandId is invalid, inactive, or does not belong to the given categories.' };
            }
        }

        if (modelId) {
            const modelResult = await this.validateModelBelongsToBrand(modelId, brandId);
            if (!modelResult.ok) return modelResult;
        }

        return { ok: true };
    }

    async validateScreenSizeRelations(
        payload: ScreenSizeRelationPayload,
    ): Promise<ValidationResult> {
        const { categoryId, brandId } = payload;

        try {
            validateObjectIdOrThrow('categoryId', categoryId);
            if (brandId) validateObjectIdOrThrow('brandId', brandId);
        } catch (error) {
            return { ok: false, reason: error instanceof Error ? error.message : 'Invalid ObjectId format' };
        }

        const category = await this.categoryRepository.findById(categoryId);
        const isCategoryActive = category && category.isActive && !category.isDeleted &&
            category.configuration.approvalStatus === CATALOG_APPROVAL_STATUS.APPROVED;

        if (!isCategoryActive || !category.configuration.hasScreenSizes) {
            return { ok: false, reason: 'categoryId refers to an invalid or inactive category, or one that does not support screen sizes.' };
        }

        if (!brandId) return { ok: true };

        const brand = await this.brandRepository.findById(brandId);
        const isBrandActive = brand && brand.isActive && !brand.isDeleted &&
            (brand.approvalStatus === CATALOG_APPROVAL_STATUS.APPROVED || brand.approvalStatus === CATALOG_APPROVAL_STATUS.PENDING);

        if (!isBrandActive || !brand.categoryIds.includes(categoryId)) {
            return { ok: false, reason: 'brandId is invalid, inactive, or does not belong to the specified category.' };
        }

        return { ok: true };
    }
}
