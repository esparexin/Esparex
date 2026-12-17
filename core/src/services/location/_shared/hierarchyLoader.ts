import mongoose from 'mongoose';
import { locationRepository } from '../../../composition/location';
import { toTitleCase } from '../../../utils/stringUtils';
import { normalizeGeoPoint } from '@esparex/shared';
import { AppError } from '../../../shared-kernel/errors/AppError';
import { buildLocationSummary, loadHierarchyMapForLocations, type CanonicalLocationDoc } from '../../../utils/locationHierarchy';
import { asString, buildDisplay, coerceLocationInput, extractObjectIdString, normalizeCoordinates, type LocationInputObject } from "../LocationService.helpers";
import { normalizeLocationNameForSearch } from '../../../utils/locationInputNormalizer';
import { formatLocationResponse } from '../../../lib/location/formatLocation';
import { type GeoJSONPoint, type NormalizedLocation } from '../../../domains/location/application/LocationHierarchyPolicy';

export { type LatLng, type GeoJSONPoint, type NormalizedLocation, type LocationAnalyticsEventType, LOCATION_POPULARITY_WEIGHTS, HOT_ZONE_SEARCH_THRESHOLD, HOT_ZONE_ADS_THRESHOLD, type HierarchyLevel, VERIFIED_LOCATION_STATUS, PUBLIC_CANONICAL_LOCATION_FILTER, REVERSE_GEOCODE_LEVEL_PRIORITY, REVERSE_GEOCODE_SETTLEMENT_LEVELS, REVERSE_GEOCODE_SETTLEMENT_MAX_DISTANCE_METERS, REVERSE_GEOCODE_REGIONAL_LEVELS, REVERSE_GEOCODE_REGIONAL_MAX_DISTANCE_METERS, LOCATION_AUTOCOMPLETE_LIMIT, ATLAS_LOCATION_SEARCH_INDEX, SEARCH_RESULT_LEVEL_PRIORITY, withPublicCanonicalLocationFilter, toLocationObjectId, roundCacheCoord, buildReverseGeocodeCacheKey, getActiveLocationById, getPublicCanonicalLocationById } from '../../../domains/location/application/LocationHierarchyPolicy';
export { normalizeGeoPoint };

export { normalizeCoordinates };

export interface NormalizedLocationResponse {
    id?: string;
    locationId?: string;
    parentId?: string | null;
    path?: string[];
    name?: string;
    /** @deprecated Use `display` instead */
    displayName?: string;
    display: string;
    /** @deprecated Use `display` instead */
    formattedAddress: string;
    address?: string;
    city: string;
    state: string;
    country: string;
    level?: string;
    pincode?: string;
    coordinates?: GeoJSONPoint;
    isActive?: boolean;
    verificationStatus?: string;
    isSnapped?: boolean;
}

export interface NormalizeLocationOptions {
    requireLocationId?: boolean;
    defaultCountry?: string;
}

/**
 * Maps a NormalizedLocation (internal) to a NormalizedLocationResponse (API).
 * Ensures flat latitude/longitude are strictly derived from coordinates.
 */
export const mapToLocationResponse = (
    normalized: NormalizedLocation
): NormalizedLocationResponse => {
    return formatLocationResponse({
        id: normalized.id,
        locationId: normalized.locationId?.toString() || normalized.id,
        parentId: normalized.parentId,
        path: normalized.path,
        name: normalized.name,
        displayName: normalized.name,
        display: normalized.display,
        formattedAddress: normalized.address || normalized.display,
        address: normalized.address,
        city: normalized.city,
        state: normalized.state,
        country: normalized.country,
        level: normalized.level,
        pincode: normalized.pincode,
        coordinates: normalized.coordinates,
        isActive: normalized.isActive,
        verificationStatus: normalized.verificationStatus,
    });
};

export const normalizeLocationResponse = (input: unknown): NormalizedLocationResponse | null => {
    const normalizedInput = coerceLocationInput(input);
    if (!normalizedInput || Object.keys(normalizedInput).length === 0) return null;

    // Use buildNormalizedFromLocationDoc to get the internal shape (sync)
    const internal = buildNormalizedFromLocationDoc(normalizedInput);

    // Ensure we pick up any loose address/pincode from input that buildNormalized might skip
    internal.address = asString(normalizedInput.address) || asString(normalizedInput.formattedAddress) || internal.address;
    internal.pincode = asString(normalizedInput.pincode) || internal.pincode;

    return mapToLocationResponse(internal);
};

export const buildNormalizedFromLocationDoc = (loc: LocationInputObject): NormalizedLocation => {
    const coords = normalizeCoordinates(loc?.coordinates);

    // When processing ad embedded location subdocuments, prefer the stored flat `city`
    // field (e.g. "Macherla") over `name` (which may be a state/district name like
    // "Andhra Pradesh"). For canonical Location model documents (Sprint 3+), `city` is
    // absent and the fallback to `name` applies unchanged.
    const city = toTitleCase(
        asString((loc as { city?: unknown })?.city) ||
        asString(loc?.name) ||
        ''
    );
    const state = toTitleCase(asString((loc as { state?: unknown })?.state) || asString(loc?.country) || '');
    const country = toTitleCase(asString(loc?.country) || '');
    const fallbackDisplay = asString(loc?.name) || asString(loc?.display);
    const rawId = asString(loc?._id);
    const locationId =
        rawId && mongoose.Types.ObjectId.isValid(rawId)
            ? new mongoose.Types.ObjectId(rawId)
            : undefined;

    return {
        id: rawId,
        locationId,
        parentId: asString(loc.parentId) || null,
        path: Array.isArray(loc.path)
            ? loc.path
                .map((entry) => asString(entry))
                .filter((entry): entry is string => Boolean(entry))
            : undefined,
        name: asString(loc?.name) || city,
        city,
        state,
        country,
        level: asString(loc?.level) || undefined,
        display: buildDisplay(city, state, fallbackDisplay),
        coordinates: coords,
        isActive: loc.isActive !== undefined ? Boolean(loc.isActive) : true,
        verificationStatus: asString(loc.verificationStatus) || 'pending',
    };
};

export const buildCanonicalDisplay = ({
    level,
    name,
    city,
    state,
    fallbackDisplay,
}: {
    level?: string;
    name: string;
    city: string;
    state: string;
    fallbackDisplay?: string;
}) => {
    if (level === 'country' || level === 'state') {
        return name || fallbackDisplay || 'Unknown Location';
    }
    if ((level === 'area' || level === 'village') && city) {
        if (state && state.toLowerCase() !== city.toLowerCase()) {
            return `${name}, ${city}, ${state}`;
        }
        return `${name}, ${city}`;
    }
    if (state) {
        return `${name}, ${state}`;
    }
    if (city && city !== name) {
        return `${name}, ${city}`;
    }
    return fallbackDisplay || name || 'Unknown Location';
};

export const mapLocationDocsToResponses = async (
    docs: LocationInputObject[]
): Promise<NormalizedLocationResponse[]> => {
    if (docs.length === 0) return [];

    const hierarchyMap = await loadHierarchyMapForLocations(
        docs as Array<CanonicalLocationDoc | null | undefined>
    );

    return docs.map((loc) => {
        const normalized = buildNormalizedFromLocationDoc(loc);
        const summary = buildLocationSummary(loc as CanonicalLocationDoc, hierarchyMap);
        const resolvedName = asString(loc?.name) || normalized.name || summary.name || summary.city || '';
        const resolvedCity =
            normalized.level === 'state' || normalized.level === 'country'
                ? normalized.city
                : summary.city || normalized.city;
        const resolvedState = summary.state || normalized.state;
        const resolvedCountry = summary.country || normalized.country;

        return mapToLocationResponse({
            ...normalized,
            name: resolvedName,
            city: resolvedCity,
            state: resolvedState,
            country: resolvedCountry,
            display: buildCanonicalDisplay({
                level: normalized.level,
                name: resolvedName,
                city: resolvedCity,
                state: resolvedState,
                fallbackDisplay: asString(loc?.display) || normalized.display,
            }),
        });
    });
};

export const resolveLocationFromDb = async (input: unknown): Promise<NormalizedLocation | null> => {
    const normalized = coerceLocationInput(input);

    const rawLocationId = extractObjectIdString(normalized);
    if (rawLocationId) {
        if (!mongoose.Types.ObjectId.isValid(rawLocationId)) {
            throw new AppError('Invalid location ID format', 400, 'INVALID_LOCATION_ID');
        }

        const loc = await locationRepository.findOne({ _id: rawLocationId, isActive: true }).lean<LocationInputObject | null>();
        if (!loc) {
            throw new AppError('Invalid or inactive location', 404, 'LOCATION_NOT_FOUND');
        }
        return buildNormalizedFromLocationDoc(loc);
    }

    const cityCandidate =
        asString(normalized.city) ||
        asString(normalized.name) ||
        asString(normalized.display) ||
        asString(normalized.formattedAddress);
    if (!cityCandidate) return null;

    const normalizedCityCandidate = normalizeLocationNameForSearch(cityCandidate);
    const cityRegex = new RegExp(`^${cityCandidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    // city/state flat fields removed in Sprint 3 — query by name + level
    const loc = await locationRepository.findOne({
        isActive: true,
        $or: [
            { normalizedName: normalizedCityCandidate },
            { name: cityRegex }
        ],
    })
        .sort({ priority: -1, createdAt: 1 })
        .lean<LocationInputObject | null>();

    if (!loc) return null;

    return buildNormalizedFromLocationDoc(loc);
};
