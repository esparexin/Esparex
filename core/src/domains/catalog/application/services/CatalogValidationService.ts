import { CATALOG_APPROVAL_STATUS, type CatalogApprovalStatusValue } from '@esparex/contracts';
import { applyCatalogGovernanceDefaults, normalizeCatalogCanonicalName as normalizeCatalogCanonicalNameGoverned } from '../../../../utils/catalogGovernance';
import type { SparePartRelationPayload, ScreenSizeRelationPayload } from '@esparex/contracts';
import { CatalogValidationService } from './CatalogValidationRules';
import { type CategoryValidationResult, type ValidationResult } from './catalogValidationServiceTypes';

export { type ValidationResult, type CategoryValidationResult } from './catalogValidationServiceTypes';
export { CatalogValidationService } from './CatalogValidationRules';

/**
 * Phase 3a (§5): the local `SparePartRelationPayload` /
 * `ScreenSizeRelationPayload` interfaces are relocated to
 * `@esparex/contracts` (canonical owner per DECISION-GATE §3) and imported
 * here. Deletion of the local names (unused beyond this file) is Phase 4 (§10).
 */

// ─── Shared Mongo query fragments (Retained for backwards compatibility if needed elsewhere) ─
export const ACTIVE_CATEGORY_QUERY = {
    isActive: true,
    isDeleted: { $ne: true } as Record<string, unknown>,
    deletedAt: null,
    approvalStatus: CATALOG_APPROVAL_STATUS.APPROVED,
};

export const ACTIVE_BRAND_QUERY = {
    isDeleted: { $ne: true } as Record<string, unknown>,
    deletedAt: null,
    isActive: true,
    approvalStatus: { $in: [CATALOG_APPROVAL_STATUS.APPROVED, CATALOG_APPROVAL_STATUS.PENDING] },
};

export const CATALOG_PUBLIC_VISIBILITY_QUERY = {
    isDeleted: { $ne: true } as Record<string, unknown>,
    deletedAt: null,
    isActive: true,
    approvalStatus: CATALOG_APPROVAL_STATUS.APPROVED,
};

// ─── Legacy Backward-Compatibility Singleton & Delegates ─────────────────────
let serviceInstance: CatalogValidationService | null = null;

export function initializeCatalogValidationService(instance: CatalogValidationService) {
    serviceInstance = instance;
}

function getServiceInstance(): CatalogValidationService {
    if (!serviceInstance) {
        // Fallback lazy initialization using dynamic import/require
        // to avoid circular dependencies and static concrete imports in tests
        const { MongoCategoryRepositoryAdapter } = require('../../adapters/outbound/database/MongoCategoryRepositoryAdapter');
        const { MongoBrandRepositoryAdapter } = require('../../adapters/outbound/database/MongoBrandRepositoryAdapter');
        const { MongoModelRepositoryAdapter } = require('../../adapters/outbound/database/MongoModelRepositoryAdapter');
        const { MongoSparePartRepositoryAdapter } = require('../../adapters/outbound/database/MongoSparePartRepositoryAdapter');
        serviceInstance = new CatalogValidationService(
            new MongoCategoryRepositoryAdapter(),
            new MongoBrandRepositoryAdapter(),
            new MongoModelRepositoryAdapter(),
            new MongoSparePartRepositoryAdapter()
        );
    }
    return serviceInstance;
}

export async function getActiveCategoryIds(requestedCategoryIds?: string[]): Promise<string[]> {
    return getServiceInstance().getActiveCategoryIds(requestedCategoryIds);
}

export async function validateActiveCategories(categoryIds: string[]): Promise<CategoryValidationResult> {
    return getServiceInstance().validateActiveCategories(categoryIds);
}

export async function validateBrandBelongsToCategory(brandId: string, categoryId: string): Promise<ValidationResult> {
    return getServiceInstance().validateBrandBelongsToCategory(brandId, categoryId);
}

export async function validateBrandIsActive(brandId: string): Promise<ValidationResult> {
    return getServiceInstance().validateBrandIsActive(brandId);
}

export async function validateCategoryIsActive(categoryId: string): Promise<ValidationResult> {
    return getServiceInstance().validateCategoryIsActive(categoryId);
}

export async function validateModelBelongsToBrand(modelId: string, brandId?: string, categoryId?: string): Promise<ValidationResult> {
    return getServiceInstance().validateModelBelongsToBrand(modelId, brandId, categoryId);
}

export async function validateAdCategoryCapability(categoryId: string): Promise<ValidationResult> {
    return getServiceInstance().validateAdCategoryCapability(categoryId);
}

export async function validateServiceCategoryCapability(categoryId: string): Promise<ValidationResult> {
    return getServiceInstance().validateServiceCategoryCapability(categoryId);
}

export async function validateListingCategoryCapability(categoryId: string, listingType: string): Promise<ValidationResult> {
    return getServiceInstance().validateListingCategoryCapability(categoryId, listingType);
}

export async function getCategorySelectionMode(categoryId: unknown): Promise<'single' | 'multi'> {
    return getServiceInstance().getCategorySelectionMode(categoryId);
}

export async function validateSparePartRelations(payload: SparePartRelationPayload): Promise<ValidationResult> {
    return getServiceInstance().validateSparePartRelations(payload);
}

export async function validateScreenSizeRelations(payload: ScreenSizeRelationPayload): Promise<ValidationResult> {
    return getServiceInstance().validateScreenSizeRelations(payload);
}

export function normalizeCatalogCanonicalName(name: string): string {
    return normalizeCatalogCanonicalNameGoverned(name);
}

export function applyCatalogNamingDefaults(doc: { name: string; canonicalName?: string }): void {
    applyCatalogGovernanceDefaults(doc as Record<string, unknown>);
}

export function isDuplicateSuggestion(name: string, existing: Array<{ name: string }>) {
    const normalized = normalizeCatalogCanonicalName(name);
    const match = existing.find(e => normalizeCatalogCanonicalName(e.name) === normalized);
    return {
        isDuplicate: !!match,
        confidence: match ? 1.0 : 0,
        matchedWith: match?.name
    };
}

export function deriveApprovalStatus(options: {
    approvalStatus?: unknown;
    isActive?: boolean | null;
    fallback?: CatalogApprovalStatusValue;
}): CatalogApprovalStatusValue {
    const { approvalStatus, isActive, fallback = CATALOG_APPROVAL_STATUS.APPROVED } = options;

    if (approvalStatus === CATALOG_APPROVAL_STATUS.APPROVED || approvalStatus === CATALOG_APPROVAL_STATUS.REJECTED) {
        return approvalStatus as CatalogApprovalStatusValue;
    }

    if (approvalStatus === CATALOG_APPROVAL_STATUS.PENDING && isActive === true) {
        return CATALOG_APPROVAL_STATUS.APPROVED;
    }

    return ((approvalStatus as string) || fallback) as CatalogApprovalStatusValue;
}
