import mongoose from 'mongoose';
import { locationRepository } from '../composition/location';
export type HierarchyLocationNode = {
    _id: mongoose.Types.ObjectId;
    name?: string;
    level?: string;
    parentId?: mongoose.Types.ObjectId | null;
    path?: mongoose.Types.ObjectId[];
    country?: string;
};

export const asString = (value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
};

type LocationIdLike = { toString: () => string } | string;

export type CanonicalLocationDoc = {
    _id?: LocationIdLike;
    name?: string;
    country?: string;
    level?: string;
    parentId?: LocationIdLike | null;
    path?: LocationIdLike[];
};

const toLocationIdString = (value: LocationIdLike | null | undefined): string | undefined => {
    if (!value) return undefined;
    if (typeof value === 'string') return value;
    return value.toString();
};

const parsePathEntries = (path: unknown): string[] =>
    Array.isArray(path)
        ? path.map((e) => toLocationIdString(e)).filter((e): e is string => Boolean(e))
        : typeof path === 'string'
            ? path.split(/[,/]/).map((e) => e.trim()).filter(Boolean)
            : [];

export const buildLocationSummary = (
    location: CanonicalLocationDoc,
    hierarchyMap: Map<string, CanonicalLocationDoc>
) => {
    const ownName = asString(location.name) || '';
    const currentLevel = asString(location.level) || '';
    const directCity = asString((location as { city?: unknown })?.city);
    const directState = asString((location as { state?: unknown })?.state);
    const hierarchyTrail = parsePathEntries(location.path)
        .map((id) => hierarchyMap.get(id))
        .filter((entry): entry is CanonicalLocationDoc => Boolean(entry));

    const findHierarchyName = (level: string): string =>
        hierarchyTrail.find((entry) => entry.level === level)?.name || '';

    let city = directCity || findHierarchyName('city');
    if (!city) {
        if (currentLevel === 'city' || currentLevel === 'district' || currentLevel === 'state' || currentLevel === 'country') {
            city = ownName;
        } else if (currentLevel === 'area' || currentLevel === 'village') {
            city = findHierarchyName('district') || ownName;
        } else {
            city = ownName;
        }
    }

    let state = directState || findHierarchyName('state');
    if (!state && currentLevel === 'state') state = ownName;

    let district = findHierarchyName('district');
    if (!district && currentLevel === 'district') district = ownName;

    const country = asString(location.country) || findHierarchyName('country') || '';

    return {
        id: toLocationIdString(location._id) || '',
        name: ownName,
        city,
        district,
        state,
        country,
        level: currentLevel,
    };
};

export const loadHierarchyMapForLocations = async (
    locations: Array<CanonicalLocationDoc | null | undefined>
): Promise<Map<string, CanonicalLocationDoc>> => {
    const hierarchyIds = new Set<string>();

    for (const location of locations) {
        if (!location) continue;

        const currentId = toLocationIdString(location._id);
        if (currentId && mongoose.Types.ObjectId.isValid(currentId)) hierarchyIds.add(currentId);

        for (const entryId of parsePathEntries(location.path)) {
            if (mongoose.Types.ObjectId.isValid(entryId)) hierarchyIds.add(entryId);
        }

        const parentId = toLocationIdString(location.parentId);
        if (parentId && mongoose.Types.ObjectId.isValid(parentId)) hierarchyIds.add(parentId);
    }

    const validObjectIds = Array.from(hierarchyIds).map((id) => new mongoose.Types.ObjectId(id));

    const hierarchyLocations: CanonicalLocationDoc[] = validObjectIds.length > 0
        ? await locationRepository.findMany({ _id: { $in: validObjectIds } })
            .select('_id name country level parentId path city state')
            .lean<CanonicalLocationDoc[]>()
        : [];

    return new Map<string, CanonicalLocationDoc>(
        hierarchyLocations.map((entry) => [String(entry._id), entry])
    );
};

export const resolveLocationSummary = async (location: CanonicalLocationDoc | null | undefined) => {
    if (!location) return null;
    const hierarchyMap = await loadHierarchyMapForLocations([location]);

    return buildLocationSummary(location, hierarchyMap);
};
