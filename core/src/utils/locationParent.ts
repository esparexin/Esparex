import { locationRepository } from '../composition/location';
import { escapeRegExp, toTitleCase } from './stringUtils';
import { normalizeLocationLevel } from '@esparex/shared';
import { toObjectId } from './idUtils';
import { type HierarchyLocationNode, asString } from './locationSummary';

export const normalizeStateLabel = (value: unknown): string => {
    if (typeof value === 'string') {
        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : 'Unknown';
    }

    if (value && typeof value === 'object') {
        const obj = value as { state?: unknown; name?: unknown; toString?: () => string };
        if (typeof obj.state === 'string' && obj.state.trim().length > 0) {
            return obj.state.trim();
        }
        if (typeof obj.name === 'string' && obj.name.trim().length > 0) {
            return obj.name.trim();
        }
        if (typeof obj.toString === 'function') {
            const str = obj.toString().trim();
            if (str.length > 0 && str !== '[object Object]') {
                return str;
            }
        }
    }

    return 'Unknown';
};

export const toExactRegex = (value: string): RegExp =>
    new RegExp(`^${escapeRegExp(value)}$`, 'i');

export const equalsIgnoreCase = (left: string | undefined, right: string | undefined) => {
    if (!left || !right) return false;
    return left.trim().toLowerCase() === right.trim().toLowerCase();
};

type ParentQueryContext = { country: string; state: string; district: string; city: string };

/** Adds an exact country filter to a parent query when a country is known. */
const withCountryFilter = (query: Record<string, unknown>, country: string): Record<string, unknown> =>
    country ? { ...query, country: toExactRegex(country) } : query;

type ParentQueryBuilder = (
    ctx: ParentQueryContext,
    baseQuery: Record<string, unknown>,
) => Record<string, unknown> | null;

/**
 * Per-level parent-query builders. Each is a flat ternary chain (depth ≤ 2);
 * the previous if/else-if chain nested 6 deep at the last branch.
 */
const PARENT_QUERY_BUILDERS: Record<string, ParentQueryBuilder> = {
    // `name` on a country-level doc matches the country via $or (older docs store it either way).
    state: (c, b) => (c.country
        ? { ...b, level: 'country', $or: [{ name: toExactRegex(c.country) }, { country: toExactRegex(c.country) }] }
        : null),
    district: (c, b) => (c.state
        ? withCountryFilter({ ...b, level: 'state', name: toExactRegex(c.state) }, c.country)
        : null),
    // Parent of a city is its district when known, else its state.
    city: (c, b) => ((!c.district && !c.state)
        ? null
        : withCountryFilter(c.district
            ? { ...b, level: 'district', name: toExactRegex(c.district) }
            : { ...b, level: 'state', name: toExactRegex(c.state || '') }, c.country)),
    // Parent of an area is a city; `name` on a city-level doc IS the city name.
    area: (c, b) => (c.city
        ? withCountryFilter({ ...b, level: 'city', name: toExactRegex(c.city) }, c.country)
        : null),
    // Parent of a village is an area; `name` on an area-level doc IS the area/city name.
    village: (c, b) => (c.city
        ? withCountryFilter({ ...b, level: 'area', name: toExactRegex(c.city) }, c.country)
        : null),
};

export const resolveParentLocation = async (params: {
    level?: unknown;
    country?: unknown;
    state?: unknown;
    district?: unknown;
    city?: unknown;
    excludeId?: unknown;
}): Promise<HierarchyLocationNode | null> => {
    const level = normalizeLocationLevel(params.level);
    if (!level || level === 'country') return null;

    const country = toTitleCase(asString(params.country));
    const state = toTitleCase(asString(params.state));
    const district = toTitleCase(asString(params.district));
    const city = toTitleCase(asString(params.city));
    const excludeId = toObjectId(params.excludeId);

    const baseQuery: Record<string, unknown> = { isActive: true };
    if (excludeId) {
        baseQuery._id = { $ne: excludeId };
    }

    // All queries now use `name` (the location's own name field) + `level` instead of
    // the removed deprecated `city`/`state` flat fields.
    // Per-level parent-query construction lives in PARENT_QUERY_BUILDERS above,
    // keeping this function's control-flow depth flat.
    const buildParentQuery = PARENT_QUERY_BUILDERS[level];
    const parentQuery = buildParentQuery
        ? buildParentQuery({ country, state, district, city }, baseQuery)
        : null;

    if (!parentQuery) return null;

    const parent = await locationRepository.findOne(parentQuery)
        .select('_id name level parentId path country priority isPopular createdAt')
        .sort({ isPopular: -1, priority: -1, createdAt: 1 })
        .lean<HierarchyLocationNode | null>();

    return parent || null;
};
