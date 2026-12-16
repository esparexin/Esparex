import type { ListingFilter } from '../../ports/ListingRepositoryPort';
import { LISTING_STATUS } from './_shared/adServiceBase';
import type { PaginationOptions } from './_shared/adServiceBase';
import { getListingRepository } from '../../../../composition/listings';
import type { IAd } from '../../../../models/Ad';

// ─────────────────────────────────────────────────
// AD SUGGESTIONS (Autocomplete)
// ─────────────────────────────────────────────────

/**
 * Returns lightweight ad title suggestions for search autocomplete.
 * Moved from adQueryController to service layer.
 */
export const getAdSuggestions = async (q: string, limit = 10): Promise<string[]> => {
    if (!q || q.length < 2) return [];
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const docs = await getListingRepository().findWithLimit(
        { title: { $regex: regex }, status: LISTING_STATUS.LIVE, isDeleted: { $ne: true } },
        undefined,
        limit
    );
    return Array.from(new Set(docs.map((d) => d.title).filter(Boolean) as string[]));
};

// ─────────────────────────────────────────────────
// AD QUEUE (Admin Moderation)
// ─────────────────────────────────────────────────

/**
 * Returns paginated ads filtered by a specific status.
 * Used for Admin moderation queues (e.g., pending review queue).
 */
export const getAdsByStatus = async (
    status: IAd['status'],
    pagination: PaginationOptions
): Promise<{ data: Record<string, unknown>[]; total: number }> => {
    const { page, limit } = pagination;
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
        getListingRepository().findWithLimit({ status, isDeleted: { $ne: true } }, { createdAt: 1 }, limit, skip),
        getListingRepository().count({ status, isDeleted: { $ne: true } })
    ]);
    const rawData: unknown = data;
    return { data: rawData as Record<string, unknown>[], total };
};

// ─────────────────────────────────────────────────
// AD LOOKUP BY SLUG (Public)
// ─────────────────────────────────────────────────

/**
 * Returns the MongoDB _id for an ad matched by its seoSlug with optional visibility filter.
 * Moved from adQueryController to service layer.
 */
export const getAdIdBySlug = async (
    slug: string,
    visibilityFilter: Pick<ListingFilter, 'isDeleted'> = {}
): Promise<string | null> => {
    // 1. Direct match (canonical behavior)
    const slugQuery: ListingFilter = { ...visibilityFilter, seoSlug: slug };
    const found = await getListingRepository().findOne(slugQuery);
    if (found) return found.id;

    // 2. Fallback: Check if the slug is in 'name-slug-ID' format (common in frontend routing)
    // Extract the last 24 hex characters at the end of a hyphenated string.
    const match = slug.match(/^(.*)-([0-9a-fA-F]{24})$/);
    if (match && match[2]) {
        const potentialId = match[2];
        const foundById = await getListingRepository().findOne({ ids: [potentialId], ...visibilityFilter });
        if (foundById) return foundById.id;
    }

    return null;
};
