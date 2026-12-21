import { LISTING_TYPE } from "@esparex/contracts";
import { sanitizeLocationLabel } from "@esparex/shared";
import { parseBrowseTokenList, serializeBrowseTokenList } from "@/lib/browse/browseFilterNormalization";
import { OBJECT_ID_PATTERN } from "./api/user/listings/listingIdNormalizer";
import { getCanonicalCategorySlug } from "@/lib/seo/canonicalSlugs";
import { readString, type PublicBrowseRouteParams, normalizePublicBrowseType, PUBLIC_SORTS, readNumber, PUBLIC_BROWSE_PATH, type BrowseCategoryRecord, resolveBrowseCategoryParam, inferPublicBrowseTypeFromPathname } from './browseParameters';

export { type PublicBrowseType, type PublicBrowseRouteParams, type ParsedPublicBrowseParams, resolveBrowseCategoryParam, normalizePublicBrowseType, parsePublicBrowseParams } from './browseParameters';
const appendIfPresent = (params: URLSearchParams, key: string, value: unknown) => {
    const normalized = readString(value);
    if (normalized) {
        params.set(key, normalized);
    }
};

export const resolvePublicBrowseCategory = (
    input: Pick<PublicBrowseRouteParams, "category" | "categoryId">,
    fallback?: unknown
): string | undefined => (
    readString(input.categoryId) ||
    readString(input.category) ||
    readString(fallback)
);

export const resolvePublicBrowseBrands = (
    input: Pick<PublicBrowseRouteParams, "brands">
): string[] => parseBrowseTokenList(input.brands);

export const buildPublicBrowseRoute = (input: PublicBrowseRouteParams = {}): string => {
    const params = new URLSearchParams();
    const type = normalizePublicBrowseType(input.type);
    const resolvedCategory = resolvePublicBrowseCategory(input);
    const normalizedLocation = sanitizeLocationLabel(readString(input.location));
    const normalizedLocationId = readString(input.locationId);
    const resolvedCategoryId =
        resolvedCategory && OBJECT_ID_PATTERN.test(resolvedCategory)
            ? resolvedCategory
            : undefined;

    if (type !== "all") {
        params.set("type", type);
    }
    appendIfPresent(params, "q", input.q);
    if (resolvedCategoryId) {
        params.set("categoryId", resolvedCategoryId);
    } else {
        appendIfPresent(params, "category", resolvedCategory);
    }
    appendIfPresent(params, "modelId", input.modelId);

    const sort = readString(input.sort);
    if (sort && PUBLIC_SORTS.has(sort)) {
        params.set("sort", sort);
    }

    const minPrice = readNumber(input.minPrice);
    if (typeof minPrice === "number" && minPrice >= 0) {
        params.set("minPrice", String(minPrice));
    }

    const maxPrice = readNumber(input.maxPrice);
    if (typeof maxPrice === "number" && maxPrice >= 0) {
        params.set("maxPrice", String(maxPrice));
    }

    appendIfPresent(params, "locationId", normalizedLocationId);
    if (normalizedLocationId) {
        appendIfPresent(params, "location", normalizedLocation);
    }
    appendIfPresent(params, "condition", input.condition);
    appendIfPresent(params, "brands", serializeBrowseTokenList(input.brands));

    const radiusKm = readNumber(input.radiusKm);
    if (typeof radiusKm === "number" && radiusKm > 0 && normalizedLocationId) {
        params.set("radiusKm", String(radiusKm));
    }

    const page = readNumber(input.page);
    if (typeof page === "number" && page > 1) {
        params.set("page", String(page));
    }

    const query = params.toString();
    return query ? `${PUBLIC_BROWSE_PATH}?${query}` : PUBLIC_BROWSE_PATH;
};

export const buildCategoryBrowseRoute = (
    category: BrowseCategoryRecord | null | undefined,
    input: Omit<PublicBrowseRouteParams, "type" | "category" | "categoryId"> = {}
): string => {
    const slug = readString(category?.slug);
    if (slug && Object.keys(input).length === 0) {
        const canonical = getCanonicalCategorySlug(slug);
        return `/category/${canonical}`;
    }
    return buildPublicBrowseRoute({
        type: LISTING_TYPE.AD,
        ...input,
        category: resolveBrowseCategoryParam(category),
    });
};

export const buildCatalogLinkedBrowseRoute = (
    input: {
        entity: "brand" | "model";
        id?: unknown;
    } & Omit<PublicBrowseRouteParams, "type" | "brands" | "modelId">
): string => {
    const { entity, id, ...rest } = input;
    const resolvedId = readString(id);

    return buildPublicBrowseRoute({
        type: LISTING_TYPE.AD,
        ...rest,
        ...(entity === "brand"
            ? { brands: resolvedId }
            : { modelId: resolvedId }),
    });
};

export const buildPublicBrowseRouteFromPathname = (
    pathname: string,
    input: Omit<PublicBrowseRouteParams, "type"> = {}
): string => buildPublicBrowseRoute({ type: inferPublicBrowseTypeFromPathname(pathname), ...input });
