import type { CatalogRequestType } from '../schema/catalogRequest.schema';

export interface CatalogRequestPayload {
    requestType: CatalogRequestType;
    categoryId: string;
    parentBrandId?: string;
    requestedName: string;
    canonicalName: string;
    slug: string;
    requestedBy: string;
    /** Optional soft reference to the related listing. Omitted for new listings. */
    listingId?: string;
}

export interface SparePartRelationPayload {
    categoryIds: string[];
    brandId?: string;
    modelId?: string;
}

export interface ScreenSizeRelationPayload {
    categoryId: string;
    brandId?: string;
}

export interface ModelHierarchyMutationPayload {
    name?: unknown;
    displayName?: unknown;
    canonicalName?: unknown;
    slug?: unknown;
    brandId?: unknown;
    parentModelId?: unknown;
    variantOfModelId?: unknown;
    hierarchyPath?: unknown;
    treeDepth?: unknown;
    isParentModel?: unknown;
}
