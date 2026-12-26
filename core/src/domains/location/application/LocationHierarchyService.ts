import { REGION_PAGE_SIZE } from '@esparex/contracts';
import type mongoose from 'mongoose';
import { parseHexObjectId, requireObjectId } from '../../../utils/idUtils';
import {
    Location,
    escapeRegExp,
    toTitleCase,
    AppError,
    asString,
    normalizeLocationLevel,
    withPublicCanonicalLocationFilter,
    mapLocationDocsToResponses
} from './_shared/locationServiceBase';
import type {
    GeoJSONPoint,
    NormalizedLocationResponse
} from './_shared/locationServiceBase';
export { normalizeGeoPoint, normalizeCoordinates } from './_shared/locationServiceBase';

const regionFields = 'name country level coordinates isPopular isActive verificationStatus parentId path';

export async function getRegionChildren(parentId: string, page: number) {
    const parent = parseHexObjectId(parentId);
    if (!parent || !Number.isSafeInteger(page) || page < 1) throw new AppError('Invalid region', 400);
    const children = await Location.find(withPublicCanonicalLocationFilter({ parentId: parent }))
        .select(regionFields).sort({ level: -1, name: 1, _id: 1 })
        .skip((page - 1) * REGION_PAGE_SIZE).limit(REGION_PAGE_SIZE + 1).lean();
    const items = await mapLocationDocsToResponses(children.slice(0, REGION_PAGE_SIZE));
    return { items, hasMore: children.length > REGION_PAGE_SIZE };
}

export const getStateLocations = async (): Promise<NormalizedLocationResponse[]> => {
    // Sprint 3: query by level='state' directly — no longer uses deprecated state field
    const stateAnchors = await Location.find(withPublicCanonicalLocationFilter({
        level: 'state' as const,
    }))
        .select(regionFields)
        .sort({ isPopular: -1, priority: -1, name: 1 })
        .lean();

    return mapLocationDocsToResponses(stateAnchors);
};

export const getCitiesByStateId = async (
    stateId: string
): Promise<NormalizedLocationResponse[]> => {
    const anchorId = parseHexObjectId(stateId);
    if (!anchorId) {
        throw new AppError('Invalid stateId', 400, 'INVALID_LOCATION_ID');
    }

    const stateAnchorDoc = await Location.findOne(
        withPublicCanonicalLocationFilter({ _id: anchorId })
    )
        .select('_id name level country')
        .lean<{ _id: mongoose.Types.ObjectId; name?: string; level?: string; country?: string } | null>();

    if (!stateAnchorDoc) return [];

    const cities = await Location.find(withPublicCanonicalLocationFilter({
        level: 'city' as const,
        $or: [
            { parentId: stateAnchorDoc._id },
            { path: stateAnchorDoc._id }
        ]
    }))
        .select(regionFields)
        .sort({ isPopular: -1, priority: -1, name: 1 })
        .lean();

    return mapLocationDocsToResponses(cities);
};

export const getAreasByCityId = async (
    cityId: string
): Promise<NormalizedLocationResponse[]> => {
    const anchorId = parseHexObjectId(cityId);
    if (!anchorId) {
        throw new AppError('Invalid cityId', 400, 'INVALID_LOCATION_ID');
    }

    const cityAnchorDoc = await Location.findOne(
        withPublicCanonicalLocationFilter({ _id: anchorId })
    )
        .select('_id name level country')
        .lean<{ _id: mongoose.Types.ObjectId; name?: string; level?: string; country?: string } | null>();

    if (!cityAnchorDoc) return [];

    const areas = await Location.find(withPublicCanonicalLocationFilter({
        level: 'area' as const,
        $or: [
            { parentId: cityAnchorDoc._id },
            { path: cityAnchorDoc._id }
        ]
    }))
        .select(regionFields)
        .sort({ isPopular: -1, priority: -1, name: 1 })
        .lean();

    return mapLocationDocsToResponses(areas);
};

export const DEFAULT_NEARBY_RADIUS_KM = 10;

export const getNearbyLocations = async (
    lat: number,
    lng: number,
    radiusKm: number
): Promise<NormalizedLocationResponse[]> => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        throw new AppError('Invalid coordinates', 400, 'INVALID_COORDINATES');
    }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        throw new AppError('Coordinates out of range', 400, 'INVALID_COORDINATES');
    }
    if (lat === 0 && lng === 0) {
        throw new AppError('Null-island coordinates are not allowed', 400, 'INVALID_COORDINATES');
    }

    const safeRadiusKm = Math.min(Math.max(Number(radiusKm) || DEFAULT_NEARBY_RADIUS_KM, 1), 500);
    const nearby = await Location.find(withPublicCanonicalLocationFilter({
        coordinates: {
            $near: {
                $geometry: { type: 'Point', coordinates: [lng, lat] },
                $maxDistance: safeRadiusKm * 1000
            }
        }
    }))
        .select(regionFields)
        .limit(50)
        .lean();

    return mapLocationDocsToResponses(nearby);
};

export const getHierarchy = async (
    parentId?: string,
    level?: string,
    state?: string
): Promise<NormalizedLocationResponse[]> => {
    const query: Record<string, unknown> = { isActive: true };
    const normalizedLevel = normalizeLocationLevel(level);
    if (normalizedLevel) {
        query.level = normalizedLevel;
    }

    const parsedParentId = parseHexObjectId(parentId);
    if (parsedParentId) {
        query.path = parsedParentId;
    } else {
        const normalizedState = toTitleCase(asString(state) || '');
        if (normalizedState) {
            if (normalizedLevel === 'state') {
                query.name = new RegExp(`^${escapeRegExp(normalizedState)}$`, 'i');
            } else {
                const stateAnchor = await Location.findOne({
                    isActive: true,
                    level: 'state',
                    name: new RegExp(`^${escapeRegExp(normalizedState)}$`, 'i')
                })
                    .select('_id')
                    .lean<{ _id: mongoose.Types.ObjectId } | null>();

                if (!stateAnchor) {
                    return [];
                }

                query.path = stateAnchor._id;
            }
        }
    }

    const hierarchyItems = await Location.find(query)
        .select(regionFields)
        .sort({ isPopular: -1, priority: -1, name: 1 })
        .limit(200)
        .lean();

    return mapLocationDocsToResponses(hierarchyItems);
};

export { getDefaultCenterLocation } from './LocationQueryService';

async function parentState(id: mongoose.Types.ObjectId): Promise<string | undefined> {
    const parent = await Location.findById(id).select('name level').lean<{ name: string; level: string } | null>();
    return parent?.level === 'state' ? parent.name : undefined;
}

export const deriveLocationMetadata = async (
    locationId?: string | mongoose.Types.ObjectId,
    rawCoordinates?: unknown
): Promise<{ city?: string; state?: string; coordinates?: GeoJSONPoint }> => {
    let city: string | undefined;
    let state: string | undefined;
    let coordinates: GeoJSONPoint | undefined;

    if (rawCoordinates) {
        try {
            const { normalizeGeoPoint } = await import('./_shared/locationServiceBase').then(m => m as { normalizeGeoPoint?: (input: unknown) => GeoJSONPoint })
            if (normalizeGeoPoint) {
                coordinates = normalizeGeoPoint(rawCoordinates);
            }
        } catch {
            coordinates = undefined;
        }
    }

    if (!locationId) {
        return { city, state, coordinates };
    }

    try {
        const id = typeof locationId === 'string' ? requireObjectId(locationId, 'locationId') : locationId;
        const loc = await Location.findById(id).select('name level parentId coordinates').lean<{ 
            _id: mongoose.Types.ObjectId; 
            name: string; 
            level: string; 
            parentId?: mongoose.Types.ObjectId; 
            coordinates?: GeoJSONPoint;
        } | null>();

        if (!loc) {
            return { city, state, coordinates };
        }

        if (!coordinates && loc.coordinates) {
            coordinates = loc.coordinates;
        }

        if (loc.level === 'city') {
            city = loc.name;
            if (loc.parentId) state = await parentState(loc.parentId);
        } else if (loc.level === 'state') {
            state = loc.name;
        } else if (loc.level === 'area' && loc.parentId) {
            const cityDoc = await Location.findById(loc.parentId).select('name parentId level').lean<{ name: string; parentId?: mongoose.Types.ObjectId; level: string } | null>();
            if (cityDoc && cityDoc.level === 'city') {
                city = cityDoc.name;
                if (cityDoc.parentId) state = await parentState(cityDoc.parentId);
            }
        }
    } catch {
        // Suppress
    }

    return { city, state, coordinates };
};
