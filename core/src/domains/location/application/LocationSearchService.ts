import type { PipelineStage, Types } from 'mongoose';
import { LOCATION_SUGGESTION_LIMIT } from '@esparex/contracts';
import { Location, logger, escapeRegExp, normalizeLocationNameForSearch, VERIFIED_LOCATION_STATUS, LOCATION_AUTOCOMPLETE_LIMIT, ATLAS_LOCATION_SEARCH_INDEX, SEARCH_RESULT_LEVEL_PRIORITY, withPublicCanonicalLocationFilter, mapLocationDocsToResponses } from './_shared/locationServiceBase';
import type { LocationInputObject, NormalizedLocationResponse } from './_shared/locationServiceBase';
import { lookupLocationByPincode } from './PincodeSearch';

export { lookupLocationByPincode } from './PincodeSearch';
export { normalizeGeoPoint, normalizeCoordinates } from './_shared/locationServiceBase';

let hasWarnedAtlasSearchFallback = false;

type SearchRow = LocationInputObject & { _id: Types.ObjectId; normalizedName?: string; matchRank: number };

function rankingStages(query: string, normalized: string): PipelineStage[] {
    const word = new RegExp(`(^|\\s)${escapeRegExp(query)}(\\s|$)`, 'i');
    const prefix = new RegExp(`^${escapeRegExp(normalized)}`);
    return [
        { $addFields: {
            matchRank: { $switch: {
                branches: [
                    { case: { $eq: ['$normalizedName', normalized] }, then: 0 },
                    { case: { $regexMatch: { input: '$name', regex: word } }, then: 1 },
                    { case: { $regexMatch: { input: { $ifNull: ['$normalizedName', ''] }, regex: prefix } }, then: 2 }
                ],
                default: 3
            } },
            levelPriority: { $switch: {
                branches: Object.entries(SEARCH_RESULT_LEVEL_PRIORITY).map(([level, rank]) =>
                    ({ case: { $eq: ['$level', level] }, then: rank })),
                default: 99
            } }
        } },
        { $sort: { matchRank: 1, isPopular: -1, levelPriority: 1, priority: -1, name: 1, _id: 1 } },
        { $limit: LOCATION_AUTOCOMPLETE_LIMIT },
        { $project: {
            name: 1, country: 1, level: 1, coordinates: 1, isPopular: 1, isActive: 1,
            verificationStatus: 1, parentId: 1, path: 1, normalizedName: 1, matchRank: 1
        } }
    ];
}

async function includeLocalities(matches: SearchRow[], normalized: string, stages: PipelineStage[], verifiedOnly: boolean) {
    const anchor = matches[0];
    if (!anchor || anchor.normalizedName !== normalized || !['city', 'district'].includes(String(anchor.level))) {
        return matches;
    }

    // District records can stand in for a city. Exclude areas of other cities in that district.
    const parent = { parentId: anchor._id };
    const hierarchy = anchor.level === 'city' ? { $or: [parent, { path: anchor._id }] } : parent;
    const filter = withPublicCanonicalLocationFilter({ level: 'area', ...hierarchy });
    const areas = await Location.aggregate<SearchRow>([
        { $match: verifiedOnly ? { ...filter, verificationStatus: VERIFIED_LOCATION_STATUS } : filter },
        ...stages
    ]);

    // Leave room for a same-name alternative in the visible suggestion window.
    const alternative = matches.slice(1).some(row => row.normalizedName === normalized);
    const local = areas.slice(0, LOCATION_SUGGESTION_LIMIT - 1 - Number(alternative));
    const seen = new Set(local.map(row => String(row._id)));
    return [anchor, ...local, ...matches.slice(1).filter(row => !seen.has(String(row._id)))]
        .slice(0, LOCATION_AUTOCOMPLETE_LIMIT);
}

export const searchLocations = async (
    q: string
): Promise<NormalizedLocationResponse[]> => {
    const query = q?.trim() || '';

    if (query.length < 2) return [];

    const normalizedQuery = normalizeLocationNameForSearch(query);
    if (!normalizedQuery) return [];

    const stages = rankingStages(query, normalizedQuery);
    let matches: SearchRow[] = [];
    try {
        matches = await Location.aggregate<SearchRow>([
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
            ...stages
        ]);
    } catch (error) {
        if (!hasWarnedAtlasSearchFallback) {
            hasWarnedAtlasSearchFallback = true;
            logger.warn('Atlas Search unavailable for location autocomplete; falling back to Mongo prefix search', {
                error: error instanceof Error ? error.message : String(error)
            });
        }
    }

    const verifiedOnly = matches.length > 0;
    if (!verifiedOnly) {
        const rawPrefix = new RegExp(`^${escapeRegExp(query)}`, 'i');
        const prefixes = Location.aggregate<SearchRow>([
            { $match: withPublicCanonicalLocationFilter({
                $or: [
                    { normalizedName: new RegExp(`^${escapeRegExp(normalizedQuery)}`) },
                    { name: rawPrefix },
                    { aliases: rawPrefix }
                ]
            }) },
            ...stages
        ]);
        // The existing text index finds words outside the prefix without a collection-wide regex.
        const words = Location.aggregate<SearchRow>([
            { $match: withPublicCanonicalLocationFilter({
                $text: { $search: `"${query.replace(/"/g, ' ')}"` }
            }) },
            ...stages
        ]).catch((error: unknown) => {
            if (error instanceof Error && 'code' in error && error.code === 27) return [];
            throw error;
        });
        const [prefixRows, wordRows] = await Promise.all([prefixes, words]);
        const ids = new Set(prefixRows.map(row => String(row._id)));
        const additional = wordRows.filter(row => row.matchRank <= 1 && !ids.has(String(row._id)));
        matches = [...prefixRows, ...additional].sort((a, b) => a.matchRank - b.matchRank)
            .slice(0, LOCATION_AUTOCOMPLETE_LIMIT);
    }
    const ranked = await includeLocalities(matches, normalizedQuery, stages, verifiedOnly);
    const mappedResponses = await mapLocationDocsToResponses(ranked);

    // If no results and query is a 6-digit Indian pincode, try Nominatim
    if (mappedResponses.length === 0 && /^\d{6}$/.test(query)) {
        const nominatimResult = await lookupLocationByPincode(query);
        if (nominatimResult) return [nominatimResult];
    }

    return mappedResponses;
};
