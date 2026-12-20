import type { Request, Response, NextFunction } from 'express';
import { LocationLevelSchema, MAX_RADIUS_KM, objectIdSchema } from '@esparex/contracts';
import { isValidLatitude, isValidLongitude } from '@esparex/shared';
import { sendErrorResponse } from "../../utils/errorResponse";
import { stripMongoOperators } from '@esparex/core';

export const validateSearchParams = (req: Request, res: Response, next: NextFunction) => {
    req.query = stripMongoOperators(req.query) as Record<string, string | string[] | undefined>;
    const { q, search, category, minPrice, maxPrice, sort, location, level } = req.query;
    const reject = (message: string) => sendErrorResponse(req, res, 400, message);

    if (search !== undefined) {
        return reject('`search` is no longer accepted. Use `q` instead.');
    }

    if (category !== undefined) {
        return reject('`category` is no longer accepted. Use `categoryId` instead.');
    }

    if (location !== undefined) {
        return reject('`location` is no longer accepted. Use `locationId` or lat/lng/radiusKm instead.');
    }

    // Search query validation
    if (q) {
        if (typeof q !== 'string') {
            return reject('Search query must be a string');
        }

        if (q.length > 100) {
            return reject('Search query must not exceed 100 characters');
        }

        // Sanitize search query
        req.query.q = q.trim();
    }

    // This middleware requires ObjectIds for both fields. The listing route also accepts location slugs.
    for (const key of ['categoryId', 'locationId'] as const) {
        const value = req.query[key];
        if (value === undefined) continue;
        if (typeof value !== 'string') return reject(`${key} must be a string`);
        const id = objectIdSchema.safeParse(value.trim());
        if (!id.success) return reject(`${key} must be a valid ObjectId`);
        req.query[key] = id.data;
    }

    // Price range validation
    if (minPrice) {
        const min = Number(minPrice);
        if (isNaN(min) || min < 0) {
            return reject('Minimum price must be a non-negative number');
        }
    }

    if (maxPrice) {
        const max = Number(maxPrice);
        if (isNaN(max) || max < 0) {
            return reject('Maximum price must be a non-negative number');
        }

        if (minPrice && max < Number(minPrice)) {
            return reject('Maximum price must be greater than minimum price');
        }
    }

    // Sort validation
    if (sort) {
        const validSorts = ['newest', 'oldest', 'price-low', 'price-high', 'relevance'];
        if (!validSorts.includes(sort as string)) {
            return reject(`Sort must be one of: ${validSorts.join(', ')}`);
        }
    }

    if (level !== undefined) {
        if (typeof level !== 'string') {
            return reject('Level must be a string');
        }
        const parsed = LocationLevelSchema.safeParse(level.trim().toLowerCase());
        if (!parsed.success) {
            return reject(`Level must be one of: ${LocationLevelSchema.options.join(', ')}`);
        }
        req.query.level = parsed.data;
    }

    // Geo validation
    const { lat, lng, radiusKm } = req.query;
    if (lat) {
        const latitude = Number(lat);
        if (!isValidLatitude(latitude)) {
            return reject('Invalid latitude. Must be between -90 and 90.');
        }
    }

    if (lng) {
        const longitude = Number(lng);
        if (!isValidLongitude(longitude)) {
            return reject('Invalid longitude. Must be between -180 and 180.');
        }
    }

    if (radiusKm) {
        const radius = Number(radiusKm);
        if (isNaN(radius) || radius < 0 || radius > MAX_RADIUS_KM) {
            return reject(`Invalid radius. Must be between 0 and ${MAX_RADIUS_KM} kilometers.`);
        }
    }

    next();
};
