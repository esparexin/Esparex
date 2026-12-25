import { Request, Response } from "express";
import { getCache, setCache, CACHE_KEYS, CACHE_TTLS } from "@esparex/core";
import { logger } from "@esparex/core";
import { sendErrorResponse } from "../../utils/errorResponse";
import { respond } from "../../utils/respond";
import { createLocationEvent } from '@esparex/core';
import { LocationResultSchema, type Coordinates } from "@esparex/contracts";
import { DEFAULT_NEARBY_RADIUS_KM, getNearbyLocations, getAreasByCityId, getCitiesByStateId, getStateLocations } from '@esparex/core';
import { lookupLocationByPincode as lookupLocationByPincodeService, searchLocations as searchLocationsService } from '@esparex/core';
import { touchLocationSearchAnalytics, logLocationEvent as logLocationAnalyticsEvent } from '@esparex/core/domains/analytics';
import { formatLocationResponse as formatCanonicalLocationResponse } from '@esparex/core';
import { getLocationConfig, type LocationLike } from './locationConfigResolver';

export { ipLocate, getDefaultCenter, geocode } from './locationDetectionController';
/* -------------------------------------------------------------------------- */
/* LOCATION CONFIG & UTILS                                                    */
/* -------------------------------------------------------------------------- */

// P4: config + center parsing live in ./locationConfigResolver (see imports above).

/* -------------------------------------------------------------------------- */
/* CONTROLLER METHODS                                                         */
/* -------------------------------------------------------------------------- */
export const searchLocations = async (req: Request, res: Response) => {
    try {
        const config = await getLocationConfig();
        if (!config.enableAutoComplete) {
            return res.json(respond({ success: true, data: [] }));
        }

        const query = Array.isArray(req.query.q) ? req.query.q[0] : req.query.q;
        if (typeof query !== 'string' || !query.trim()) {
            return res.json(respond({ success: true, data: [] }));
        }

        const trimmed = query.trim();
        if (trimmed.length < config.autoCompleteMinChars) {
            return res.json(respond({ success: true, data: [] }));
        }

        const results = await searchLocationsService(trimmed);
        const locationIds = results
            .map((item: { id?: string }) => item.id)
            .filter((value): value is string => typeof value === 'string' && value.length > 0);

        void touchLocationSearchAnalytics(locationIds).catch((error: unknown) => {
            logger.warn('Failed to update location analytics', { error: error instanceof Error ? error.message : String(error) });
        });

        const cacheKey = CACHE_KEYS.searchCity(trimmed.toLowerCase());
        const cached = await getCache<LocationLike[]>(cacheKey);
        if (cached) {
            return res.json(respond({ success: true, data: cached }));
        }

        const formatted = results.map(formatCanonicalLocationResponse);
        if (formatted.length > 0) {
            await setCache(cacheKey, formatted, CACHE_TTLS.CITY_SEARCH);
        }

        return res.json(respond({ success: true, data: formatted }));
    } catch (error: unknown) {
        logger.error('searchLocations error', { error: error instanceof Error ? error.message : String(error) });
        return sendErrorResponse(req, res, 500, "Failed to search locations");
    }
};

export const nearby = async (req: Request<Record<string, string>, unknown, Coordinates>, res: Response) => {
    try {
        const config = await getLocationConfig();
        if (!config.enableAutoComplete) return res.json(respond({ success: true, data: [] }));
        const [lng, lat] = req.body.coordinates;
        const results = await getNearbyLocations(lat, lng, Math.min(config.maxSearchRadius, DEFAULT_NEARBY_RADIUS_KM));
        const data = LocationResultSchema.array().parse(results);
        return res.json(respond({ success: true, data }));
    } catch {
        return sendErrorResponse(req, res, 500, "Failed to load nearby locations");
    }
};

export const lookupPincode = async (req: Request, res: Response) => {
    try {
        const pincode = Array.isArray(req.query.pincode) ? req.query.pincode[0] : req.query.pincode;
        if (typeof pincode !== 'string' || !pincode.trim()) {
            return sendErrorResponse(req, res, 400, "Pincode is required");
        }

        const trimmed = pincode.trim();
        if (!/^\d{6}$/.test(trimmed)) {
            return sendErrorResponse(req, res, 400, "Pincode must be exactly 6 digits");
        }

        const cacheKey = `location:pincode:${trimmed}`;
        const cached = await getCache<LocationLike>(cacheKey);
        if (cached) {
            return res.json(respond({ success: true, data: cached }));
        }

        const match = await lookupLocationByPincodeService(trimmed);
        if (!match) {
            return res.json(respond({ success: false, data: null }));
        }

        const location = formatCanonicalLocationResponse(match);
        await setCache(cacheKey, location, CACHE_TTLS.CITY_SEARCH);
        return res.json(respond({ success: true, data: location }));
    } catch (error: unknown) {
        logger.error("lookupPincode error", { error: error instanceof Error ? error.message : String(error) });
        return sendErrorResponse(req, res, 500, "Failed to resolve pincode");
    }
};

export const getStates = async (req: Request, res: Response) => {
    try {
        const states = await getStateLocations();
        return res.json(respond({ success: true, data: states }));
    } catch (error: unknown) {
        logger.error('getStates error', { error: error instanceof Error ? error.message : String(error) });
        return sendErrorResponse(req, res, 500, 'Failed to fetch states');
    }
};

export const getCities = async (req: Request, res: Response) => {
    try {
        const stateId = Array.isArray(req.query.stateId) ? req.query.stateId[0] : req.query.stateId;
        if (typeof stateId !== 'string' || !stateId.trim()) {
            return sendErrorResponse(req, res, 400, 'stateId is required');
        }

        const cities = await getCitiesByStateId(stateId.trim());
        return res.json(respond({ success: true, data: cities }));
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to fetch cities';
        if (/invalid stateid/i.test(message)) return sendErrorResponse(req, res, 400, 'Invalid stateId');
        logger.error('getCities error', { error: message });
        return sendErrorResponse(req, res, 500, 'Failed to fetch cities');
    }
};

export const getAreas = async (req: Request, res: Response) => {
    try {
        const cityId = Array.isArray(req.query.cityId) ? req.query.cityId[0] : req.query.cityId;
        if (typeof cityId !== 'string' || !cityId.trim()) {
            return sendErrorResponse(req, res, 400, 'cityId is required');
        }

        const areas = await getAreasByCityId(cityId.trim());
        return res.json(respond({ success: true, data: areas }));
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to fetch areas';
        if (/invalid cityid/i.test(message)) return sendErrorResponse(req, res, 400, 'Invalid cityId');
        logger.error('getAreas error', { error: message });
        return sendErrorResponse(req, res, 500, 'Failed to fetch areas');
    }
};

export const logLocationEvent = async (req: Request, res: Response) => {
    try {
        const { source, city, state, coordinates, reason, eventType, locationId } = req.body as {
            source?: string; city?: string; state?: string;
            coordinates?: { type: 'Point', coordinates: [number, number] };
            reason?: string; eventType?: string; locationId?: string;
        };

        const userId = (req.user)?._id;

        if (typeof locationId === 'string' && locationId.length > 0 && typeof eventType === 'string' && eventType.length > 0) {
            try {
                await logLocationAnalyticsEvent({ locationId, eventType });
            } catch (error: unknown) {
                const message = error instanceof Error ? error.message : String(error);
                if (/invalid|inactive/i.test(message)) {
                    return sendErrorResponse(req, res, 400, 'Invalid or inactive locationId');
                }
                logger.warn('Failed to write location analytics from log-event', {
                    locationId, eventType, error: message
                });
            }
        }
        await createLocationEvent({
            source,
            city,
            state,
            coordinates,
            reason,
            userId,
        });
        return res.json(respond({ success: true }));
    } catch {
        return sendErrorResponse(req, res, 500, "Failed to log location event");
    }
};
