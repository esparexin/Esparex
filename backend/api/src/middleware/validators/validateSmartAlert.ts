import type { Request, Response, NextFunction } from 'express';
import { smartAlertBodyBaseSchema, MIN_RADIUS_KM, MAX_RADIUS_KM } from '@esparex/contracts';
import mongoose from 'mongoose';
import { isValidGeoPoint } from "@esparex/shared";

export const validateSmartAlert = (req: Request, res: Response, next: NextFunction) => {
    const reject = (error: string) => {
        res.status(400).json({ success: false, error, status: 400 });
    };
    const { alertName, name, criteria, frequency } = req.body as {
        alertName?: string; name?: string;
        criteria?: Record<string, unknown>; frequency?: unknown;
    };

    const incomingName = typeof name === 'string'
        ? name
        : (typeof alertName === 'string' ? alertName : undefined);

    // Preserve the original 50-character limit and both output aliases for older callers.
    if (!incomingName) {
        return reject('Alert name is required');
    }

    const trimmedName = incomingName.trim();
    if (trimmedName.length < 3 || trimmedName.length > 50) {
        return reject('Alert name must be between 3 and 50 characters');
    }

    // Criteria validation
    if (!criteria || typeof criteria !== 'object') {
        return reject('Alert criteria is required');
    }

    for (const field of ['category', 'brand', 'model'] as const) {
        const id = criteria[`${field}Id`];
        if (id && !mongoose.Types.ObjectId.isValid(id as string)) {
            return reject(`Invalid ${field} ID`);
        }
        if (criteria[field] && typeof criteria[field] !== 'string') {
            return reject(`${field[0].toUpperCase()}${field.slice(1)} must be a string`);
        }
    }

    // Price validation
    if (criteria.minPrice !== undefined) {
        const minPrice = Number(criteria.minPrice);
        if (isNaN(minPrice) || minPrice < 0) {
            return reject('Minimum price must be a non-negative number');
        }
        criteria.minPrice = minPrice;
    }

    if (criteria.maxPrice !== undefined) {
        const maxPrice = Number(criteria.maxPrice);
        if (isNaN(maxPrice) || maxPrice < 0) {
            return reject('Maximum price must be a non-negative number');
        }

        if (criteria.minPrice !== undefined && maxPrice < (criteria.minPrice as number)) {
            return reject('Maximum price must be greater than minimum price');
        }
        criteria.maxPrice = maxPrice;
    }

    if (frequency !== undefined) {
        const normalized = String(frequency).toLowerCase();
        if (!smartAlertBodyBaseSchema.shape.frequency.safeParse(normalized).success) {
            return reject('Frequency must be daily or instant');
        }
        (req.body as Record<string, unknown>).frequency = normalized;
    }

    const reqBody = req.body as Record<string, unknown>;
    const { radiusKm } = reqBody;
    if (radiusKm !== undefined) {
        const radius = smartAlertBodyBaseSchema.shape.radiusKm.unwrap().safeParse(radiusKm);
        if (!radius.success) {
            return reject(`Radius must be between ${MIN_RADIUS_KM} and ${MAX_RADIUS_KM} kilometers`);
        }
        reqBody.radiusKm = radius.data;
    }

    // Coordinates strict bounds validation — uses isValidGeoPoint() from shared/utils/geoUtils
    // Checks: GeoJSON Point structure, lng[-180..180], lat[-90..90], null-island [0,0] rejection
    const { coordinates } = reqBody;
    if (coordinates !== undefined) {
        if (!isValidGeoPoint(coordinates)) {
            return reject('Coordinates must be a valid GeoJSON Point with longitude [-180, 180] and latitude [-90, 90]. Coordinates [0,0] are not allowed.');
        }
    }

    // Normalize name field for controller
    (req.body as Record<string, unknown>).name = trimmedName;
    (req.body as Record<string, unknown>).alertName = trimmedName;

    next();
};
