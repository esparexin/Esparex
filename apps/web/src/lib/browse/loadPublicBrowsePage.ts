import { LISTING_CACHE_TAG } from '@esparex/contracts';
import { isLocalHttpHost } from '@esparex/shared';
import { cookies } from 'next/headers';
import { AUTH_COOKIE_NAME } from '@/lib/authHelpers';
import { buildUserApiUrl, type ServerFetchOptions } from '@/lib/api/user/server';
import { resolveRuntimeApiOrigin } from '@/lib/api/runtimeApiBase';
import { API_ROUTES } from '@/lib/api/routes';
import { getCategories } from '@/lib/api/user/categories';
import { getAdsPage, type ListingFilters } from '@/lib/api/user/listings';
import { OBJECT_ID_PATTERN } from '@/lib/api/user/listings/listingIdNormalizer';
import type { ParsedPublicBrowseParams } from '@/lib/publicBrowseRoutes';
import { PUBLIC_BROWSE_SORT_MAP, type SortOption } from '@/lib/publicBrowseSort';
import { resolveBrowseCategorySelection } from './browseFilterNormalization';

export function listingFetchOptions(
    store: Pick<Awaited<ReturnType<typeof cookies>>, 'get'>
): ServerFetchOptions {
    const session = store.get(AUTH_COOKIE_NAME)?.value;
    if (!session) return { next: { revalidate: 60, tags: [LISTING_CACHE_TAG] } };

    const target = new URL(buildUserApiUrl(API_ROUTES.USER.LISTINGS));
    const local = isLocalHttpHost(target.hostname);
    if (target.origin !== resolveRuntimeApiOrigin() || target.username || target.password ||
        (local && process.env.NEXT_PUBLIC_APP_ENV === 'production') ||
        (target.protocol !== 'https:' && !(local && target.protocol === 'http:'))) {
        throw new Error('Invalid listing API origin');
    }
    return {
        cache: 'no-store',
        redirect: 'error',
        headers: { Accept: 'application/json', Cookie: `${AUTH_COOKIE_NAME}=${encodeURIComponent(session)}` },
    };
}

type CategoryFilter = Pick<ListingFilters, 'categoryId' | 'category'>;

const buildBrowseFilters = (
    parsed: ParsedPublicBrowseParams,
    categoryFilter: CategoryFilter
): ListingFilters => {
    return {
        status: 'live' as const,
        type: parsed.type,
        page: parsed.page ?? 1,
        limit: 20,
        ...(parsed.q ? { search: parsed.q } : {}),
        ...categoryFilter,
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

// Category metadata is optional during SSR. An absent seed lets useBrowseAdsData retry in the browser.
export function loadBrowseCategories() {
    return getCategories({ fetchOptions: { next: { revalidate: 3600 } } }).catch(() => undefined);
}

export async function loadPublicBrowsePage(parsed: ParsedPublicBrowseParams, route: 'search' | 'services') {
    const category = parsed.categoryId ?? parsed.category;
    const isSlug = Boolean(category && !OBJECT_ID_PATTERN.test(category));
    const filters = route === 'services' ? { ...parsed, type: 'service' as const } : parsed;
    const categories = loadBrowseCategories();
    const fetchOptions = listingFetchOptions(await cookies());
    const loadResults = (filter: CategoryFilter) => getAdsPage(buildBrowseFilters(filters, filter), {
        endpoint: API_ROUTES.USER.LISTINGS,
        fetchOptions,
    });

    const idFilter = category && !isSlug ? { categoryId: category } : {};
    if (isSlug || route === 'services') {
        const initialCategories = await categories;
        let filter: CategoryFilter = idFilter;
        if (isSlug) {
            const selection = resolveBrowseCategorySelection(category, initialCategories);
            if (selection.categoryId) filter = { categoryId: selection.categoryId };
            // When the catalog is unavailable, the listing API can still resolve the slug.
            else if (!initialCategories) filter = { category: selection.category };
        }
        return { initialCategories, initialResults: await loadResults(filter) };
    }

    const [initialCategories, initialResults] = await Promise.all([categories, loadResults(idFilter)]);
    return { initialCategories, initialResults };
}
