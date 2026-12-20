import type { Category } from '../schema/catalog.schema';

/** Public catalog projections include older endpoints returning Mongo identifiers. */
export type CatalogOptionDTO = Pick<Category, 'name' | 'icon'> &
    Partial<Pick<Category, 'id' | 'slug'>> & { _id?: string; brand?: string };

type CatalogItems = CatalogOptionDTO[] | { items: CatalogOptionDTO[] };
export type CatalogOptionsResponse = CatalogItems | { data: CatalogItems };

export interface HierarchyTreeModelNode {
    id: string;
    name: string;
    isActive: boolean;
    approvalStatus?: 'pending' | 'approved' | 'rejected';
    variants?: HierarchyTreeModelNode[];
}

export interface HierarchyTreeBrandNode {
    id: string;
    name: string;
    isActive: boolean;
    approvalStatus?: 'pending' | 'approved' | 'rejected';
    models: HierarchyTreeModelNode[];
}

export interface HierarchyTreeCategoryNode {
    id: string;
    name: string;
    slug: string;
    listingType: string[];
    hasScreenSizes: boolean;
    isActive: boolean;
    brands: HierarchyTreeBrandNode[];
}

export interface HierarchyTreeResponse {
    summary: {
        categories: number;
        brands: number;
        models: number;
        variants?: number;
    };
    categories: HierarchyTreeCategoryNode[];
}
