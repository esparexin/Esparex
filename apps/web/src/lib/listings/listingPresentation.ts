import { LISTING_TYPE, type ListingTypeValue } from "@esparex/contracts";
import { normalizeOptionalObjectId } from "@/lib/normalizeOptionalObjectId";
import { OBJECT_ID_PATTERN } from "@/lib/api/user/listings/listingIdNormalizer";

export { resolveListingLocationLabel, resolveBusinessLocationLabel, type ResolvedSparePart, resolveListingSpareParts, resolveListingSparePartsCount } from './listingLocationLabels';
type ListingCategoryLike = {
    listingType?: unknown;
    category?: unknown;
    categoryId?: unknown;
    categoryName?: unknown;
};

const toReadableLabel = (value: unknown): string | null => {
    if (typeof value !== "string" && typeof value !== "number") {
        return null;
    }

    const normalized = String(value).trim();
    if (!normalized || OBJECT_ID_PATTERN.test(normalized) || normalized === "Category") {
        return null;
    }

    return normalized;
};

export function resolveReadableListingReferenceLabel(value: unknown): string | null {
    if (value && typeof value === "object") {
        const record = value as Record<string, unknown>;
        return (
            toReadableLabel(record.name) ??
            toReadableLabel(record.title) ??
            toReadableLabel(record.label) ??
            null
        );
    }

    return toReadableLabel(value);
}

export type ResolvedListingType = ListingTypeValue | undefined;

export function resolveListingTypeValue(
    listing: { listingType?: unknown } | null | undefined
): ResolvedListingType {
    if (
        listing?.listingType === LISTING_TYPE.AD ||
        listing?.listingType === LISTING_TYPE.SERVICE ||
        listing?.listingType === LISTING_TYPE.SPARE_PART
    ) {
        return listing.listingType;
    }

    return undefined;
}

export function resolveListingTypeBadge(
    listing: { listingType?: unknown } | null | undefined
) {
    const listingType = resolveListingTypeValue(listing);
    if (!listingType) {
        return null;
    }

    if (listingType === LISTING_TYPE.SERVICE) {
        return {
            type: listingType,
            label: "Service",
            icon: "wrench" as const,
            // design-token-ignore: main-branch badge parity — Service keeps main emerald treatment (Phase A visual-consistency rule)
            className: "bg-emerald-50 text-emerald-700 border-emerald-200",
        };
    }

    if (listingType === LISTING_TYPE.SPARE_PART) {
        return {
            type: listingType,
            label: "Parts",
            icon: "cpu" as const,
            className: "bg-primary/10 text-foreground border-primary/30",
        };
    }

    return {
        type: listingType,
        label: "Device",
        icon: "device" as const,
        // design-token-ignore: main-branch badge parity — Device keeps main Ad blue treatment (Phase A visual-consistency rule)
        className: "bg-blue-50 text-blue-700 border-blue-200",
    };
}

export function resolveListingTypeFromTab(tab: unknown): ResolvedListingType {
    if (tab === "services") {
        return LISTING_TYPE.SERVICE;
    }
    if (tab === "spare-parts") {
        return LISTING_TYPE.SPARE_PART;
    }
    return LISTING_TYPE.AD;
}

export function resolveListingCategoryLabel(    listing: ListingCategoryLike | null | undefined,
    fallback = "Category"
): string {
    const explicitLabel =
        resolveReadableListingReferenceLabel(listing?.categoryName) ??
        resolveReadableListingReferenceLabel(listing?.category);

    if (explicitLabel) {
        return explicitLabel;
    }

    if (listing?.listingType === LISTING_TYPE.SERVICE) {
        return "Service";
    }

    if (listing?.listingType === LISTING_TYPE.SPARE_PART) {
        return "Spare Part";
    }

    return fallback;
}

export function resolveListingCategoryBrowseValue(
    listing: ListingCategoryLike | null | undefined
): string | undefined {
    return (
        normalizeOptionalObjectId(listing?.categoryId) ??
        resolveReadableListingReferenceLabel(listing?.categoryName) ??
        resolveReadableListingReferenceLabel(listing?.category) ??
        undefined
    );
}

const INVALID_TITLE_PATTERNS = [
    /websocket\.js:/i,
    /websocket\s+connection/i,
    /webpack/i,
    /http:\/\//i,
    /https:\/\//i,
    /^error:/i,
    /^uncaught/i,
    /^failed to/i,
    /^syntaxerror/i,
    /^undefined$/i,
    /^null$/i,
    /\[object\s+object\]/i,
];

const HTML_ENTITY_MAP: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
};

/** Generic presentation title sanitizer preventing runtime error string leakage */
export function sanitizeListingTitle(
    rawTitle: unknown,
    listing?: ListingCategoryLike | null
): string {
    if (!rawTitle || typeof rawTitle !== "string") {
        return resolveListingCategoryLabel(listing, "Listing");
    }

    const trimmed = String(rawTitle)
        .replace(/&(amp|lt|gt|quot|#39);/g, (match) => HTML_ENTITY_MAP[match] || match)
        .replace(/\*\*/g, "")
        .trim();
    if (!trimmed) {
        return resolveListingCategoryLabel(listing, "Listing");
    }

    if (INVALID_TITLE_PATTERNS.some((pattern) => pattern.test(trimmed))) {
        return resolveListingCategoryLabel(listing, "Listing");
    }

    return trimmed;
}
