import { API_ROUTES } from '@/lib/api/routes';
import { getCategories } from '@/lib/api/user/categories';
import { getAdsPage, type ListingFilters } from '@/lib/api/user/listings';
import { OBJECT_ID_PATTERN } from '@/lib/api/user/listings/listingIdNormalizer';
import type { ParsedPublicBrowseParams } from '@/lib/publicBrowseRoutes';
import { PUBLIC_BROWSE_SORT_MAP, type SortOption } from '@/lib/publicBrowseSort';
import { resolveBrowseCategorySelection } from './browseFilterNormalization';

const buildBrowseFilters = (
    parsed: ParsedPublicBrowseParams,
    resolvedCategoryId?: string
): ListingFilters => {
    return {
        status: 'live' as const,
        type: parsed.type,
        page: parsed.page ?? 1,
        limit: 20,
        ...(parsed.q ? { search: parsed.q } : {}),
        ...(resolvedCategoryId ? { categoryId: resolvedCategoryId } : {}),
        ...(parsed.modelId ? { modelId: parsed.modelId } : {}),
        ...(parsed.sort ? { sortBy: PUBLIC_BROWSE_SORT_MAP[parsed.sort as SortOption] } : {}),
        ...(typeof parsed.minPrice === "number" ? { minPrice: parsed.minPrice } : {}),
        ...(typeof parsed.maxPrice === "number" ? { maxPrice: parsed.maxPrice } : {}),
        ...(parsed.locationId ? { locationId: parsed.locationId } : {}),
        ...(parsed.condition ? { deviceCondition: parsed.condition } : {}),
        ...(parsed.brands ? { brandId: parsed.brands } : {}),
        ...(typeof parsed.radiusKm === "number" && parsed.locationId ? { radiusKm: parsed.radiusKm } : {}),
    };
};

export async function loadPublicBrowsePage(parsed: ParsedPublicBrowseParams, route: 'search' | 'services') {
    const category = parsed.categoryId ?? parsed.category;
    const isSlug = Boolean(category && !OBJECT_ID_PATTERN.test(category));
    const filters = route === 'services' ? { ...parsed, type: 'service' as const } : parsed;
    const categories = getCategories({ fetchOptions: { next: { revalidate: 3600 } } });
    const loadResults = (categoryId?: string) => getAdsPage(buildBrowseFilters(filters, categoryId), {
        endpoint: API_ROUTES.USER.LISTINGS,
        fetchOptions: { next: { revalidate: 60 } },
    });

    if (isSlug || route === 'services') {
        const initialCategories = await categories;
        const categoryId = isSlug
            ? resolveBrowseCategorySelection(category, initialCategories).categoryId
            : category || undefined;
        return { initialCategories, initialResults: await loadResults(categoryId) };
    }

    const [initialCategories, initialResults] = await Promise.all([categories, loadResults(category || undefined)]);
    return { initialCategories, initialResults };
}
