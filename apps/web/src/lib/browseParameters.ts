import { type ListingQueryParams, LISTING_TYPE, type ListingTypeValue } from "@esparex/contracts";
import { sanitizeLocationLabel } from "@esparex/shared";
import { serializeBrowseTokenList } from "@/lib/browse/browseFilterNormalization";

export type PublicBrowseType = "all" | ListingTypeValue;

export interface PublicBrowseRouteParams {
    type?: unknown;
    q?: unknown;
    category?: unknown;
    categoryId?: unknown;
    modelId?: unknown;
    sort?: unknown;
    minPrice?: unknown;
    maxPrice?: unknown;
    location?: unknown;
    locationId?: unknown;
    brands?: unknown;
    condition?: unknown;
    radiusKm?: unknown;
    page?: unknown;
}

export interface ParsedPublicBrowseParams {
    type: PublicBrowseType;
    q?: string;
    category?: string;
    categoryId?: string;
    modelId?: string;
    sort?: string;
    minPrice?: number;
    maxPrice?: number;
    location?: string;
    locationId?: string;
    brands?: string;
    condition?: ListingQueryParams["deviceCondition"];
    radiusKm?: number;
    page?: number;
    [key: string]: unknown;
}

export type BrowseCategoryRecord = {
    id?: unknown;
    slug?: unknown;
};

type SearchParamsRecord = Record<string, string | string[] | undefined>;

export const PUBLIC_BROWSE_PATH = "/search";

const PUBLIC_BROWSE_TYPES = new Set<PublicBrowseType>(["all", LISTING_TYPE.AD, LISTING_TYPE.SERVICE, LISTING_TYPE.SPARE_PART]);

export const PUBLIC_SORTS = new Set(["relevance", "newest", "price_low_high", "price_high_low"]);

export const readString = (value: unknown): string | undefined => {
    if (typeof value !== "string") {
        return undefined;
    }

    const normalized = value.trim();
    return normalized ? normalized : undefined;
};

export const readNumber = (value: unknown): number | undefined => {
    if (typeof value === "number") {
        return Number.isFinite(value) ? value : undefined;
    }

    const raw = readString(value);
    if (!raw) {
        return undefined;
    }

    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : undefined;
};

const readSearchParamValue = (input: SearchParamsRecord, key: string): string | undefined => {
    const value = input[key];
    return Array.isArray(value) ? readString(value[0]) : readString(value);
};

const hasSearchGetter = (value: unknown): value is { get(key: string): string | null } =>
    typeof value === "object" &&
    value !== null &&
    "get" in value &&
    typeof (value as { get?: unknown }).get === "function";

export const resolveBrowseCategoryParam = (
    input: BrowseCategoryRecord | null | undefined
): string | undefined => (
    readString(input?.id) ||
    readString(input?.slug)
);

export const normalizePublicBrowseType = (value: unknown): PublicBrowseType => {
    const normalized = readString(value)?.toLowerCase();
    return normalized && PUBLIC_BROWSE_TYPES.has(normalized as PublicBrowseType)
        ? (normalized as PublicBrowseType)
        : "all";
};

export const inferPublicBrowseTypeFromPathname = (pathname?: string | null): PublicBrowseType => {
    const normalizedPathname = pathname?.toLowerCase() || "";
    if (normalizedPathname.includes("spare-part")) {
        return LISTING_TYPE.SPARE_PART;
    }
    if (normalizedPathname.includes("service")) {
        return LISTING_TYPE.SERVICE;
    }
    return LISTING_TYPE.AD;
};

export const parsePublicBrowseParams = (
    input: URLSearchParams | { get(key: string): string | null } | SearchParamsRecord
): ParsedPublicBrowseParams => {
    const read = (key: string): string | undefined => {
        if (hasSearchGetter(input)) {
            return readString(input.get(key));
        }
        return readSearchParamValue(input as SearchParamsRecord, key);
    };

    const type = normalizePublicBrowseType(read("type"));
    const sort = read("sort");
    const condition = read("condition") ?? read("deviceCondition");
    const page = readNumber(read("page"));

    return {
        type,
        q: read("q"),
        category: read("category"),
        categoryId: read("categoryId"),
        modelId: read("modelId"),
        sort: sort && PUBLIC_SORTS.has(sort) ? sort : undefined,
        minPrice: readNumber(read("minPrice")),
        maxPrice: readNumber(read("maxPrice")),
        location: sanitizeLocationLabel(read("location")),
        locationId: read("locationId"),
        brands: serializeBrowseTokenList(read("brands") ?? read("brandId")),
        condition: condition === "power_on" || condition === "power_off" ? condition : undefined,
        radiusKm: readNumber(read("radiusKm")),
        page: page && Number.isSafeInteger(page) && page > 0 ? page : undefined,
    };
};
