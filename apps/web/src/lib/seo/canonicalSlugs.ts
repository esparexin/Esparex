import { CatalogFacade } from '@esparex/shared';

const { canonicalizeCategorySlug, CANONICAL_CATEGORY_SLUG_ALIASES } = CatalogFacade.category.normalize;
export const CANONICAL_SLUG_MAPPING = CANONICAL_CATEGORY_SLUG_ALIASES;

// Preserve route segments that contain no ASCII slug characters.
export function getCanonicalCategorySlug(slug: string): string {
    return canonicalizeCategorySlug(slug) || slug?.toLowerCase().trim() || '';
}
