import mongoose from 'mongoose';
import { env } from '../../../config/env';
import { locationRepository } from '../../../composition/location';
import { CACHE_KEYS } from '../../../utils/redisCache';
import { asString, type LocationInputObject } from "../../../services/location/LocationService.helpers";
import { type LocationLevel } from '../../../utils/locationInputNormalizer';

export interface LatLng {
    lat: number;
    lng: number;
}

export interface GeoJSONPoint {
    type: 'Point';
    coordinates: [number, number];
}

export interface NormalizedLocation {
    locationId?: mongoose.Types.ObjectId;
    id?: string;
    parentId?: string | null;
    path?: string[];
    name?: string;
    city: string;
    state: string;
    country: string;
    level?: string;
    display: string;
    address?: string;
    pincode?: string;
    coordinates?: GeoJSONPoint;
    isActive?: boolean;
    verificationStatus?: string;
}

export type LocationAnalyticsEventType =
    | 'location_search'
    | 'ad_view'
    | 'ad_post';

export const LOCATION_POPULARITY_WEIGHTS = {
    adsCount: 0.3,
    searchCount: 0.2,
    viewCount: 0.2
} as const;

export const HOT_ZONE_SEARCH_THRESHOLD = 100;

export const HOT_ZONE_ADS_THRESHOLD = 50;

export type HierarchyLevel = LocationLevel;

export const VERIFIED_LOCATION_STATUS = 'verified' as const;

export const PUBLIC_CANONICAL_LOCATION_FILTER = {
    isActive: true,
    // Canonical master-data rows were imported before verificationStatus
    // existed. Treat missing status as public/verified until data is backfilled.
    // Also include 'pending' status so auto-detection works for newly added cities.
    verificationStatus: { $in: [VERIFIED_LOCATION_STATUS, 'pending', null] },
} as const;

export const REVERSE_GEOCODE_LEVEL_PRIORITY: Record<HierarchyLevel, number> = {
    country: 1,
    state: 2,
    district: 3,
    city: 4,
    area: 5,
    village: 6
};

export const REVERSE_GEOCODE_SETTLEMENT_LEVELS: HierarchyLevel[] = ['area', 'village', 'city', 'district'];

export const REVERSE_GEOCODE_SETTLEMENT_MAX_DISTANCE_METERS = 50_000;

export const REVERSE_GEOCODE_REGIONAL_LEVELS: HierarchyLevel[] = ['state', 'country'];

export const REVERSE_GEOCODE_REGIONAL_MAX_DISTANCE_METERS = 250_000;

export const LOCATION_AUTOCOMPLETE_LIMIT = 10;

export const ATLAS_LOCATION_SEARCH_INDEX = env.ATLAS_LOCATION_SEARCH_INDEX;

export const SEARCH_RESULT_LEVEL_PRIORITY: Record<string, number> = {
    city: 1,
    district: 2,
    area: 3,
    village: 4,
    state: 5,
    country: 6
};

export const withPublicCanonicalLocationFilter = <T extends Record<string, unknown>>(query: T): T & typeof PUBLIC_CANONICAL_LOCATION_FILTER => ({
    ...PUBLIC_CANONICAL_LOCATION_FILTER,
    ...query,
});

/**
 * Resolves and normalizes location data from various input formats.
 * Master logic for coordinate flipping [lng, lat] -> {lat, lng}
 */
export const toLocationObjectId = (locationId: unknown): mongoose.Types.ObjectId | null => {
    const value = asString(locationId);
    if (!value || !mongoose.Types.ObjectId.isValid(value)) {
        return null;
    }
    return new mongoose.Types.ObjectId(value);
};

export const roundCacheCoord = (value: number): string => Number(value.toFixed(3)).toString();

export const buildReverseGeocodeCacheKey = (lat: number, lng: number): string =>
    CACHE_KEYS.reverseGeocode(roundCacheCoord(lat), roundCacheCoord(lng));

export const getActiveLocationById = async (locationId: unknown): Promise<LocationInputObject | null> => {
    const objectId = toLocationObjectId(locationId);
    if (!objectId) return null;

    return locationRepository.findOne({ _id: objectId, isActive: true })
        .select('name country level coordinates isPopular isActive verificationStatus parentId path')
        .lean<LocationInputObject | null>();
};

export const getPublicCanonicalLocationById = async (locationId: unknown): Promise<LocationInputObject | null> => {
    const objectId = toLocationObjectId(locationId);
    if (!objectId) return null;

    return locationRepository.findOne(withPublicCanonicalLocationFilter({ _id: objectId }))
        .select('name country level coordinates isPopular isActive verificationStatus parentId path')
        .lean<LocationInputObject | null>();
};
