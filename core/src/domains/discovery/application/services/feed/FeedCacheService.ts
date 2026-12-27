import { CACHE_NAMESPACES, listingCacheIdentity } from '../../../../../utils/redisCache';
import { HomeFeedRequest, ParsedHomeFeedCursor, toCursorKey } from './FeedCursorService';

export const buildHomeFeedCacheKey = (
    input: HomeFeedRequest,
    cursor: ParsedHomeFeedCursor | null,
    limit: number
): string => {
    const { listingType = 'all', ...filters } = input;
    const location = filters.location?.trim().toLowerCase();
    const identity = listingCacheIdentity({ ...filters, location, cursor: toCursorKey(cursor), limit });
    return `${CACHE_NAMESPACES.HOME_FEED}:${listingType}:${identity}`;
};
