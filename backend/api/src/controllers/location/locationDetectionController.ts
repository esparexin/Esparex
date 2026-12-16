import { Request, Response } from "express";
import net from 'net';
import { logger } from "@esparex/core";
import { sendErrorResponse } from "../../utils/errorResponse";
import { getSystemConfigDoc } from "@esparex/core";
import { env } from '@esparex/core';
import { respond } from "../../utils/respond";
import { getDefaultCenterLocation } from '@esparex/core';
import { reverseGeocode as reverseGeocodeService } from '@esparex/core';
import { formatLocationResponse as formatCanonicalLocationResponse } from '@esparex/core';
import { getLocationConfig, toConfiguredCenter } from './locationConfigResolver';
import { validateOutboundUrl, isPrivateIpAddress } from '@esparex/core';

export const ipLocate = async (req: Request, res: Response) => {
    try {
        res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate, max-age=0');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');

        const apiKey = env.IPAPI_KEY;
        const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() || req.socket.remoteAddress || '';
        const isLocalhost = ip === '::1' || ip === '127.0.0.1' || ip === 'localhost';

        if (isLocalhost || isPrivateIpAddress(ip)) {
            return res.json(respond({ success: true, data: null }));
        }

        // Validate IP format to prevent arbitrary parameter injection / SSRF traversal
        if (net.isIP(ip) === 0) {
            logger.warn('IP geolocation request blocked: invalid IP format', { ip });
            return res.json(respond({ success: false, data: null }));
        }

        const safeIp = encodeURIComponent(ip);
        const baseUrl = new URL(`https://ipapi.co/${safeIp}/json/`);
        if (apiKey) {
            baseUrl.searchParams.set('key', apiKey);
        }

        const outboundCheck = validateOutboundUrl(baseUrl.toString());

        if (!outboundCheck.valid || !outboundCheck.url) {
            logger.warn('IP geolocation request blocked by SSRF guard', { url: baseUrl.toString(), reason: outboundCheck.reason });
            return res.json(respond({ success: false, data: null }));
        }

        const targetUrlString = outboundCheck.url.href;

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);

        let data: Record<string, unknown>;
        try {
            const response = await fetch(targetUrlString, {
                headers: { Accept: 'application/json', 'User-Agent': 'Esparex/1.0' },
                signal: controller.signal,
            });
            clearTimeout(timeout);
            if (!response.ok) {
                 logger.warn('ipapi.co request failed', { status: response.status });
                 return res.json(respond({ success: false, data: null }));
            }
            data = await response.json() as Record<string, unknown>;

            if (data?.error) {
                logger.warn('ipapi.co returned error', { reason: data.reason, message: data.message });
                return res.json(respond({ success: false, data: null }));
            }
        } catch (error: unknown) {
            clearTimeout(timeout);
            logger.error('ipLocate fetch error', { error: error instanceof Error ? error.message : String(error) });
            return res.json(respond({ success: false, data: null }));
        }

        if (!data?.city || !data?.region || data.latitude == undefined || data.longitude == undefined) {
            return res.json(respond({ success: false, data: null }));
        }

        const lat = Number(data.latitude);
        const lng = Number(data.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
            return res.json(respond({ success: false, data: null }));
        }

        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
            return res.json(respond({ success: false, data: null }));
        }

        // Refinement: Try to snap IP coordinates to our internal hierarchy for better precision
        try {
            const config = await getLocationConfig();
            if (config.enableReverseGeocoding) {
                const internalLocation = await reverseGeocodeService(lat, lng);
                if (internalLocation && (internalLocation.level === 'city' || internalLocation.level === 'area')) {
                    return res.json(respond({ success: true, data: internalLocation }));
                }
            }
        } catch (error: unknown) {
            logger.warn('IP-Geocode refinement failed', { error: error instanceof Error ? error.message : String(error) });
        }

        const response = formatCanonicalLocationResponse({
            city: String(data.city),
            state: String(data.region),
            country: String(data.country_name || 'Unknown'),
            coordinates: { type: 'Point', coordinates: [lng, lat] }
        });

        return res.json(respond({ success: true, data: response }));
    } catch (error: unknown) {
        logger.error('ipLocate error', { error: error instanceof Error ? error.message : String(error) });
        return res.json(respond({ success: false, data: null }));
    }
};

export const getDefaultCenter = async (req: Request, res: Response) => {
    try {
        const configDoc = await getSystemConfigDoc();
        const rawCenter = (configDoc as { location?: { defaultCenter?: unknown } })?.location?.defaultCenter;
        const center = await getDefaultCenterLocation(toConfiguredCenter(rawCenter));
        return res.json(respond({ success: true, data: center }));
    } catch (error: unknown) {
        logger.error('getDefaultCenter error', { error: error instanceof Error ? error.message : String(error) });
        return sendErrorResponse(req, res, 500, "Failed to resolve default center");
    }
};

export const geocode = async (req: Request, res: Response) => {
    try {
        const config = await getLocationConfig();
        if (!config.enableReverseGeocoding) return res.json(respond({ success: true, data: null }));

        let lng: number;
        let lat: number;

        const queryLat = req.query.lat;
        const queryLng = req.query.lng;

        const coordinates =
            req.query.coordinates ??
            (queryLat && queryLng
                ? [Number(queryLng), Number(queryLat)]
                : undefined);

        if (coordinates) {
            try {
                let coordsObj: unknown;
                if (typeof coordinates === 'string') {
                    coordsObj = JSON.parse(coordinates);
                } else {
                    coordsObj = coordinates;
                }
                const { normalizeGeoPoint } = await import('@esparex/shared');
                const validGeo = normalizeGeoPoint(coordsObj);
                lng = validGeo.coordinates[0];
                lat = validGeo.coordinates[1];
            } catch {
                return sendErrorResponse(req, res, 400, "Invalid coordinates");
            }
        } else {
            return sendErrorResponse(req, res, 400, "Invalid coordinates");
        }

        const best = await reverseGeocodeService(lat, lng);
        return res.json(respond({ success: true, data: best }));
    } catch (error: unknown) {
        logger.error('geocode error', { error: error instanceof Error ? error.message : String(error) });
        const message = error instanceof Error ? error.message : 'Geocode failed';
        const statusCode = /Invalid|range|Null-island/i.test(message) ? 400 : 500;
        return sendErrorResponse(req, res, statusCode, message);
    }
};
