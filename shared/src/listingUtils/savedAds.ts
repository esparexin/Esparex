import {
    SAVED_ADS_MAX_LIMIT, SAVED_ADS_MAX_PAGE, savedAdsResponseSchema, type SavedAdProjection,
} from '@esparex/contracts';

// Publish only a complete snapshot. Missing listings can leave even a non-final page empty.
export async function collectSavedAds(read: (params: { page: number; limit: number }) => Promise<unknown>) {
    const rows = new Map<string, SavedAdProjection>();
    let limit = SAVED_ADS_MAX_LIMIT;
    for (let page = 1; page <= SAVED_ADS_MAX_PAGE; page++) {
        const { data, pagination } = savedAdsResponseSchema.parse(await read({ page, limit }));
        if (pagination.page !== page || (page > 1 && pagination.limit !== limit)) {
            throw new Error('Unexpected saved listings page');
        }
        for (const item of data) rows.set(item.id, item);
        if (!pagination.hasMore) return Array.from(rows.values());
        limit = pagination.limit;
    }
    throw new Error('Incomplete saved listings response');
}
