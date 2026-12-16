import { Location, logger, escapeRegExp, normalizeLocationNameForSearch, VERIFIED_LOCATION_STATUS, LOCATION_AUTOCOMPLETE_LIMIT, ATLAS_LOCATION_SEARCH_INDEX, SEARCH_RESULT_LEVEL_PRIORITY, withPublicCanonicalLocationFilter, mapLocationDocsToResponses } from './_shared/locationServiceBase';
import type { LocationInputObject, NormalizedLocationResponse } from './_shared/locationServiceBase';
import { lookupLocationByPincode } from '../../domains/location/application/PincodeSearch';

export { lookupLocationByPincode } from '../../domains/location/application/PincodeSearch';
export { normalizeGeoPoint, normalizeCoordinates } from './_shared/locationServiceBase';

let hasWarnedAtlasSearchFallback = false;

export const searchLocations = async (
    q: string
): Promise<NormalizedLocationResponse[]> => {
    const query = q?.trim() || '';

    if (query.length < 2) return [];

    const normalizedQuery = normalizeLocationNameForSearch(query);
    if (!normalizedQuery) return [];

    const escapedNormalizedQuery = escapeRegExp(normalizedQuery);

    try {
        const atlasResults = await Location.aggregate<Array<LocationInputObject & {
            normalizedName?: string;
            priority?: number;
            isPopular?: boolean;
            searchScore?: number;
            exactPrefixRank?: number;
            levelPriority?: number;
        }>>([
            {
                $search: {
                    index: ATLAS_LOCATION_SEARCH_INDEX,
                    compound: {
                        filter: [
                            {
                                equals: {
                                    path: 'isActive',
                                    value: true
                                }
                            },
                            {
                                equals: {
                                    path: 'verificationStatus',
                                    value: VERIFIED_LOCATION_STATUS
                                }
                            }
                        ],
                        should: [
                            {
                                autocomplete: {
                                    query: normalizedQuery,
                                    path: 'normalizedName',
                                    tokenOrder: 'sequential',
                                    fuzzy: { maxEdits: 1, prefixLength: Math.min(2, normalizedQuery.length) },
                                    score: { boost: { value: 8 } }
                                }
                            },
                            {
                                autocomplete: {
                                    query,
                                    path: 'name',
                                    tokenOrder: 'sequential',
                                    fuzzy: { maxEdits: 1, prefixLength: Math.min(2, query.length) },
                                    score: { boost: { value: 6 } }
                                }
                            },
                            {
                                autocomplete: {
                                    query,
                                    path: 'aliases',
                                    tokenOrder: 'sequential',
                                    fuzzy: { maxEdits: 1, prefixLength: Math.min(2, query.length) },
                                    score: { boost: { value: 5 } }
                                }
                            }
                        ],
                        minimumShouldMatch: 1
                    }
                }
            },
            {
                $project: {
                    name: 1,
                    country: 1,
                    level: 1,
                    coordinates: 1,
                    isPopular: 1,
                    isActive: 1,
                    verificationStatus: 1,
                    parentId: 1,
                    path: 1,
                    normalizedName: 1,
                    priority: 1,
                    searchScore: { $meta: 'searchScore' }
                }
            },
            {
                $addFields: {
                    exactPrefixRank: {
                        $cond: [
                            {
                                $regexMatch: {
                                    input: { $ifNull: ['$normalizedName', ''] },
                                    regex: `^${escapedNormalizedQuery}`
                                }
                            },
                            0,
                            1
                        ]
                    },
                    levelPriority: {
                        $switch: {
                            branches: [
                                { case: { $eq: ['$level', 'city'] }, then: SEARCH_RESULT_LEVEL_PRIORITY.city },
                                { case: { $eq: ['$level', 'district'] }, then: SEARCH_RESULT_LEVEL_PRIORITY.district },
                                { case: { $eq: ['$level', 'area'] }, then: SEARCH_RESULT_LEVEL_PRIORITY.area },
                                { case: { $eq: ['$level', 'village'] }, then: SEARCH_RESULT_LEVEL_PRIORITY.village },
                                { case: { $eq: ['$level', 'state'] }, then: SEARCH_RESULT_LEVEL_PRIORITY.state },
                                { case: { $eq: ['$level', 'country'] }, then: SEARCH_RESULT_LEVEL_PRIORITY.country }
                            ],
                            default: 99
                        }
                    }
                }
            },
            {
                $sort: {
                    exactPrefixRank: 1,
                    isPopular: -1,
                    priority: -1,
                    levelPriority: 1,
                    name: 1
                }
            },
            { $limit: LOCATION_AUTOCOMPLETE_LIMIT }
        ]);

        if (atlasResults.length > 0) {
            return mapLocationDocsToResponses(atlasResults as LocationInputObject[]);
        }
    } catch (error) {
        if (!hasWarnedAtlasSearchFallback) {
            hasWarnedAtlasSearchFallback = true;
            logger.warn('Atlas Search unavailable for location autocomplete; falling back to Mongo prefix search', {
                error: error instanceof Error ? error.message : String(error)
            });
        }
    }

    const normalizedRegex = new RegExp(`^${escapedNormalizedQuery}`, 'i');
    const rawPrefixRegex = new RegExp(`^${escapeRegExp(query)}`, 'i');
    const primaryResults = await Location.find(withPublicCanonicalLocationFilter({
        $or: [
            { normalizedName: normalizedRegex },
            { name: rawPrefixRegex },
            { aliases: rawPrefixRegex }
        ]
    }))
        .select('name country level coordinates isPopular isActive verificationStatus parentId path aliases')
        .sort({ isPopular: -1, priority: -1, name: 1 })
        .limit(LOCATION_AUTOCOMPLETE_LIMIT)
        .lean();

    const mapped = primaryResults.slice(0, LOCATION_AUTOCOMPLETE_LIMIT);

    const mappedResponses = await mapLocationDocsToResponses(mapped);

    // If no results and query is a 6-digit Indian pincode, try Nominatim
    if (mappedResponses.length === 0 && /^\d{6}$/.test(query)) {
        const nominatimResult = await lookupLocationByPincode(query);
        if (nominatimResult) return [nominatimResult];
    }

    return mappedResponses;
};
