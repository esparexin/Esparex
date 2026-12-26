import { apiClient } from "@/lib/api/client";
import type { EsparexRequestConfig } from "@/lib/api/client";
import { toApiResult } from "@/lib/api/result";
import { API_ROUTES } from "@esparex/shared";
export type { Location } from "@esparex/contracts";

import { RegionPageSchema, RegionQuerySchema, LocationResultSchema, type Location, type Coordinates } from "@esparex/contracts";

export async function locationRegions(parentId: string | undefined, page: number, signal: AbortSignal) {
    const params = parentId ? RegionQuerySchema.parse({ parentId, page }) : undefined;
    const route = params ? API_ROUTES.USER.LOCATIONS_REGIONS : API_ROUTES.USER.LOCATIONS_STATES;
    const { data, error } = await toApiResult<unknown>(
        apiClient.get(route, { params, signal, silent: true, skipHealthCheck: true })
    );
    if (error) throw error;
    if (params) return RegionPageSchema.parse(data);
    const items = LocationResultSchema.array().parse(data).sort((a, b) => a.name.localeCompare(b.name));
    return { items, hasMore: false };
}

export async function nearbyLocations(origin: Coordinates, signal?: AbortSignal): Promise<Location[]> {
    const { data, error } = await toApiResult<unknown>(
        apiClient.post(API_ROUTES.USER.LOCATIONS_NEARBY, origin, { signal, silent: true, skipHealthCheck: true })
    );
    if (error) throw error;
    return LocationResultSchema.array().parse(data);
}

/* -------------------------------------------------------------------------- */
/* SEARCH LOCATIONS (TEXT SEARCH)                                             */
/* -------------------------------------------------------------------------- */

export const searchLocations = async (
    query: string, signal?: AbortSignal
): Promise<Location[]> => {
    const { data: result, error } = await toApiResult<Location[]>(
        apiClient.get(API_ROUTES.USER.LOCATIONS, {
            params: { q: query },
            signal,
            silent: true, // The picker displays the error and retry action inline.
            skipHealthCheck: true,
        })
    );

    if (error) throw error;
    if (!Array.isArray(result)) throw new Error("Invalid location search response");
    return result;
};

/* -------------------------------------------------------------------------- */
/* GPS → REVERSE GEOCODE (PRIMARY, HIGH ACCURACY) [GET]                       */
/* -------------------------------------------------------------------------- */

export const reverseGeocode = async (
    lat: number,
    lng: number
): Promise<Location | null> => {
    const config: EsparexRequestConfig = {
        // Do NOT add a _ts cache-buster here. The backend sets
        // Cache-Control: public, max-age=300 via publicCacheControl(),
        // and a unique query param per request defeats that caching,
        // causing 4s+ Nominatim calls on every geocode. The backend
        // cache is intentional — location data is stable for minutes.
        // (Removed 2026-10-07: was causing duplicate 4s requests.)
        params: { lat, lng },
        skipHealthCheck: true,
        silent: true,
    };
    const { data: result } = await toApiResult<Location>(
        apiClient.get(API_ROUTES.USER.LOCATIONS_GEOCODE, config)
    );

    return result;
};
