import type { HydratedDocument } from 'mongoose';
import { locationRepository } from '../../../composition/location';
import type { ILocation } from '../../../models/Location';
import { getListingRepository } from '../../../composition/listings';
import type { ListingFilter } from '../../listings/ports/ListingRepositoryPort';
import User from '../../../models/User';
import { LOCATION_STATUS, type LocationLevel } from '@esparex/contracts';
import { isValidObjectId } from '../../../utils/idUtils';
import logger from '../../../utils/logger';
import {
    Location, formatLocationResponse, withPublicCanonicalLocationFilter, type NormalizedLocationResponse,
    mapLocationDocsToResponses, type LocationInputObject, normalizeLocationLevel } from './_shared/locationServiceBase';

const LOCATION_LIST_HINT = { isActive: 1, createdAt: -1 } as const;
let hasWarnedLocationListHintFailure = false;

/**
 * Handles read operations and paginated queries for the Location domain via LocationRepositoryPort.
 */

import { LocationCacheService } from './LocationCacheService';

export interface CanonicalLocationQueryResult {
    lat?: number;
    lng?: number;
    state?: string;
    level?: LocationLevel;
    city?: string;
}

export const resolveCanonicalLocationForQuery = async (
    locationId: string | undefined
): Promise<CanonicalLocationQueryResult | null> => {
    if (!locationId || !isValidObjectId(locationId)) {
        return null;
    }

    const loc = await findLocationByIdLean<LocationInputObject>(
        locationId,
        'name country level coordinates isPopular isActive verificationStatus parentId path'
    );
    if (!loc) return null;

    const [response] = await mapLocationDocsToResponses([loc]);
    if (!response) return null;

    const normalizedLevel = normalizeLocationLevel(response.level);
    const isRegion = normalizedLevel === 'state' || normalizedLevel === 'country';
    const coords = response.coordinates?.coordinates;
    const hasValidCoords = Array.isArray(coords) && Number.isFinite(coords[0]) && Number.isFinite(coords[1]);

    return {
        lat: !isRegion && hasValidCoords ? Number(coords[1]) : undefined,
        lng: !isRegion && hasValidCoords ? Number(coords[0]) : undefined,
        state: response.state || undefined,
        level: normalizedLevel,
        city: response.city || undefined,
    };
};

export const findLocationById = async (id: string | undefined): Promise<HydratedDocument<ILocation> | null> => {
    if (!id) return null;
    
    // 🚀 CACHE-ASIDE: Check secondary layer first
    const cached = (await LocationCacheService.get(id)) as HydratedDocument<ILocation> | null;
    if (cached) return cached;

    const location = await locationRepository.findById(id) as HydratedDocument<ILocation> | null;
    if (location) {
        const docToCache: unknown = location.toObject ? location.toObject() : location;
        LocationCacheService.set(id, docToCache as Record<string, unknown>).catch(() => {});
    }
    return location;
};

export const findLocationByIdLean = async <T>(id: string | undefined, select: string) => {
    if (!id) return null;

    // For lean lookups with custom select, we check if the full doc is cached
    // If not cached, we fetch from DB. We don't cache partials to avoid key explosion.
    const cached: unknown = await LocationCacheService.get(id);
    if (cached) {
        // If select is provided, we might need to filter. 
        // For simplicity, if cached, we return the cached doc as is if it satisfies the requirement.
        return cached as T;
    }

    const location = await locationRepository.findById(id).select(select).lean<T | null>();
    return location;
};


export const findActiveParentById = async (id: string): Promise<{ _id: unknown; level?: string; path?: unknown } | null> =>
    locationRepository.findOne({ _id: id, isActive: true })
        .select('_id level path')
        .lean<{ _id: unknown; level?: string; path?: unknown } | null>();

export const locationExists = async (id: string) =>
    locationRepository.exists({ _id: id, isActive: true });

export const findLocationParent = async (parentId: unknown): Promise<{ _id: unknown; level?: string; path?: unknown; country?: string } | null> =>
    locationRepository.findById(parentId)
        .select('_id level path country')
        .lean<{ _id: unknown; level?: string; path?: unknown; country?: string } | null>();


export const findDuplicateLocation = async (
    name: string,
    country: string,
    level: ILocation['level'],
    parentId: unknown
) =>
    locationRepository.findOne({
        name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
        country,
        level,
        parentId: parentId || null,
    });

export const getDistinctStateLocations = async () =>
    locationRepository.findMany({ isActive: true, level: 'state' })
        .select('name')
        .lean<Array<{ name?: string }>>();

export const getLocationsPaginated = async (
    query: Record<string, unknown>,
    skip: number,
    limit: number
): Promise<{ locations: unknown[]; total: number }> => {
    const hasAnyFilter = Object.keys(query).length > 0;

    const buildQuery = () =>
        locationRepository.findMany(query)
            .select('_id name slug country level parentId path coordinates isActive verificationStatus createdAt updatedAt')
            .lean()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

    const getTotal = async () => {
        if (!hasAnyFilter) return locationRepository.estimatedDocumentCount();
        try {
            return await locationRepository.countDocuments(query).hint(LOCATION_LIST_HINT);
        } catch (error) {
            if (!hasWarnedLocationListHintFailure) {
                hasWarnedLocationListHintFailure = true;
                logger.warn('Location count hint unavailable; retrying without hint', {
                    error: error instanceof Error ? error.message : String(error),
                });
            }
            return locationRepository.countDocuments(query);
        }
    };

    const getLocations = async () => {
        if (!hasAnyFilter) return buildQuery();
        try {
            return await buildQuery().hint(LOCATION_LIST_HINT);
        } catch (error) {
            if (!hasWarnedLocationListHintFailure) {
                hasWarnedLocationListHintFailure = true;
                logger.warn('Location list hint unavailable; retrying without hint', {
                    error: error instanceof Error ? error.message : String(error),
                });
            }
            return buildQuery();
        }
    };

    const [total, locations] = await Promise.all([getTotal(), getLocations()]);
    return { locations: locations, total };
};

export const getModerationQueuePaginated = async (page: number, limit: number) => {
    const query = { verificationStatus: LOCATION_STATUS.PENDING };
    const [total, locations] = await Promise.all([
        locationRepository.countDocuments(query).hint({ verificationStatus: 1, createdAt: 1 }),
        locationRepository.findMany(query)
            .select('_id name city district state country level coordinates isActive verificationStatus requestedBy createdAt')
            .lean()
            .populate('requestedBy', 'firstName lastName email')
            .sort({ createdAt: 1 })
            .skip((page - 1) * limit)
            .limit(limit),
    ]);
    return { total, locations };
};


export const countAdsForLocation = async (query: Record<string, unknown>) =>
    getListingRepository().count(query as ListingFilter);

export const countUsersForLocation = async (query: Record<string, unknown>) =>
    User.countDocuments(query);

export const getDefaultCenterLocation = async (
    configuredCenter?: { lat?: number; lng?: number }
): Promise<(NormalizedLocationResponse & { source: 'default' }) | null> => {
    const configuredLat = Number(configuredCenter?.lat);
    const configuredLng = Number(configuredCenter?.lng);
    const hasConfiguredCenter =
        Number.isFinite(configuredLat) &&
        Number.isFinite(configuredLng) &&
        (configuredLat !== 0 || configuredLng !== 0);

    const projection = 'name country level coordinates isPopular isActive verificationStatus parentId path';
    const order = { priority: -1, name: 1 } as const;
    let selected;
    if (hasConfiguredCenter) {
        const point: [number, number] = [configuredLng, configuredLat];
        const coordinates = { type: 'Point' as const, coordinates: point };
        selected = await Location.findOne(withPublicCanonicalLocationFilter({
            coordinates: { $near: { $geometry: coordinates, $maxDistance: 250000 } },
        })).select(projection).lean();

        if (!selected) {
            return {
                ...formatLocationResponse({
                    name: 'Default Center',
                    display: 'Default Center',
                    city: 'Default Center',
                    state: '',
                    country: 'Unknown',
                    level: 'city',
                    coordinates,
                }),
                source: 'default',
            };
        }
    } else {
        selected = await Location.findOne(
            withPublicCanonicalLocationFilter({ level: 'city' as const, isPopular: true })
        ).select(projection).sort(order).lean();
        if (!selected) {
            selected = await Location.findOne({ isActive: true, level: 'city' })
                .select(projection).sort(order).lean();
        }
    }
    if (!selected) return null;
    const [mapped] = await mapLocationDocsToResponses([selected]);
    return mapped ? { ...mapped, source: 'default' } : null;
};
