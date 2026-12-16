import mongoose from 'mongoose';
import { locationRepository } from '../composition/location';
import { toTitleCase } from './stringUtils';
import { asString, type CanonicalLocationDoc, loadHierarchyMapForLocations, buildLocationSummary } from './locationSummary';
import { toExactRegex, equalsIgnoreCase } from './locationParent';

export const resolveLocationScope = async (params: {
    country?: unknown;
    state?: unknown;
    district?: unknown;
    city?: unknown;
}) => {
    const country = toTitleCase(asString(params.country));
    const state = toTitleCase(asString(params.state));
    const district = toTitleCase(asString(params.district));
    const city = toTitleCase(asString(params.city));

    const deepestLevel = city
        ? 'city'
        : district
            ? 'district'
            : state
                ? 'state'
                : country
                    ? 'country'
                    : null;

    if (!deepestLevel) {
        return {
            rootIds: null as mongoose.Types.ObjectId[] | null,
            locationIds: null as mongoose.Types.ObjectId[] | null,
            filters: { country, state, district, city },
        };
    }

    if (deepestLevel === 'country' && country) {
        const countryLocationIds = await locationRepository.distinct('_id', {
            isActive: true,
            country: toExactRegex(country),
        });

        return {
            rootIds: countryLocationIds.map((value) => value instanceof mongoose.Types.ObjectId ? value : new mongoose.Types.ObjectId(String(value))),
            locationIds: countryLocationIds.map((value) => value instanceof mongoose.Types.ObjectId ? value : new mongoose.Types.ObjectId(String(value))),
            filters: { country, state, district, city },
        };
    }

    const query: Record<string, unknown> = {
        isActive: true,
        level: deepestLevel,
    };

    if (deepestLevel === 'state' && state) {
        query.name = toExactRegex(state);
        if (country) {
            query.country = toExactRegex(country);
        }
    } else if (deepestLevel === 'district' && district) {
        query.name = toExactRegex(district);
        if (country) {
            query.country = toExactRegex(country);
        }
    } else if (deepestLevel === 'city' && city) {
        query.name = toExactRegex(city);
        if (country) {
            query.country = toExactRegex(country);
        }
    }

    const candidates = await locationRepository.findMany(query)
        .select('_id name country level parentId path')
        .lean<CanonicalLocationDoc[]>();

    if (candidates.length === 0) {
        return {
            rootIds: [] as mongoose.Types.ObjectId[],
            locationIds: [] as mongoose.Types.ObjectId[],
            filters: { country, state, district, city },
        };
    }

    const hierarchyMap = await loadHierarchyMapForLocations(candidates);
    const matchedRootIds = candidates
        .filter((candidate) => {
            const summary = buildLocationSummary(candidate, hierarchyMap);
            if (country && !equalsIgnoreCase(summary.country, country)) return false;
            if (state && !equalsIgnoreCase(summary.state, state)) return false;
            if (district && !equalsIgnoreCase(summary.district, district)) return false;
            if (city && !equalsIgnoreCase(summary.city, city)) return false;
            return true;
        })
        .map((candidate) => candidate._id)
        .filter((value): value is mongoose.Types.ObjectId => value instanceof mongoose.Types.ObjectId || mongoose.Types.ObjectId.isValid(String(value)))
        .map((value) => value instanceof mongoose.Types.ObjectId ? value : new mongoose.Types.ObjectId(String(value)));

    if (matchedRootIds.length === 0) {
        return {
            rootIds: [] as mongoose.Types.ObjectId[],
            locationIds: [] as mongoose.Types.ObjectId[],
            filters: { country, state, district, city },
        };
    }

    const locationIds = await locationRepository.distinct('_id', {
        isActive: true,
        $or: [
            { _id: { $in: matchedRootIds } },
            { path: { $in: matchedRootIds } },
        ],
    });

    return {
        rootIds: matchedRootIds,
        locationIds: locationIds.map((value) => value instanceof mongoose.Types.ObjectId ? value : new mongoose.Types.ObjectId(String(value))),
        filters: { country, state, district, city },
    };
};
