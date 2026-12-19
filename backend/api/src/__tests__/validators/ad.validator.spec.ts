import { describe, expect, it, jest } from '@jest/globals';
import type { Request, Response } from 'express';
import { SmartAlertCreateSchema } from '@esparex/contracts';
import { validateSearchParams, validateSmartAlert } from '../../middleware/securityValidators';
import {
    getAdsQuerySchema,
    homeFeedQuerySchema,
    markAsSoldSchema,
    trendingAdsQuerySchema,
} from '@esparex/core';

const validObjectId = '507f1f77bcf86cd799439011';

describe('getAdsQuerySchema', () => {
    it('accepts canonical sellerId query filter', () => {
        const parsed = getAdsQuerySchema.parse({
            page: '1',
            limit: '20',
            sellerId: validObjectId,
        });

        expect(parsed.sellerId).toBe(validObjectId);
    });

    it('rejects deprecated userId alias query filter', () => {
        expect(() =>
            getAdsQuerySchema.parse({
                page: '1',
                limit: '20',
                userId: validObjectId,
            })
        ).toThrow(/userId/i);
    });

    it('accepts string locationId (e.g. hyderabad) as well as MongoDB ObjectId', () => {
        const parsedSlug = getAdsQuerySchema.parse({
            page: '1',
            limit: '20',
            locationId: 'hyderabad',
        });
        expect(parsedSlug.locationId).toBe('hyderabad');

        const parsedObjectId = getAdsQuerySchema.parse({
            page: '1',
            limit: '20',
            locationId: validObjectId,
        });
        expect(parsedObjectId.locationId).toBe(validObjectId);
    });

    it('accepts valid deviceCondition enum and rejects invalid values', () => {
        const parsedOn = getAdsQuerySchema.parse({
            page: '1',
            limit: '20',
            deviceCondition: 'power_on',
        });
        expect(parsedOn.deviceCondition).toBe('power_on');

        const parsedOff = getAdsQuerySchema.parse({
            page: '1',
            limit: '20',
            deviceCondition: 'power_off',
        });
        expect(parsedOff.deviceCondition).toBe('power_off');

        expect(() =>
            getAdsQuerySchema.parse({
                page: '1',
                limit: '20',
                deviceCondition: 'broken_screen',
            })
        ).toThrow();
    });

    it('rejects deprecated text aliases for search/category/location filters', () => {
        expect(() =>
            getAdsQuerySchema.parse({
                page: '1',
                limit: '20',
                search: 'iphone',
                category: 'phones',
                location: 'Pune',
            })
        ).toThrow(/search|category|location/i);
    });
});

describe('homeFeedQuerySchema', () => {
    it('accepts canonical locationId/categoryId feed filters', () => {
        const parsed = homeFeedQuerySchema.parse({
            limit: '12',
            locationId: validObjectId,
            categoryId: validObjectId,
        });

        expect(parsed.limit).toBe(12);
        expect(parsed.locationId).toBe(validObjectId);
        expect(parsed.categoryId).toBe(validObjectId);
    });

    it('rejects deprecated feed location/category aliases', () => {
        expect(() =>
            homeFeedQuerySchema.parse({
                limit: '12',
                location: 'Pune',
                category: 'phones',
            })
        ).toThrow(/location|category/i);
    });

    it('accepts valid listingType query parameters (all, ad, service, spare_part)', () => {
        const types = ['all', 'ad', 'service', 'spare_part'] as const;
        for (const type of types) {
            const parsed = homeFeedQuerySchema.parse({
                limit: '12',
                listingType: type,
            });
            expect(parsed.listingType).toBe(type);
        }
    });

    it('rejects invalid listingType query parameters', () => {
        expect(() =>
            homeFeedQuerySchema.parse({
                limit: '12',
                listingType: 'invalid_type',
            })
        ).toThrow();
    });
});

describe('trendingAdsQuerySchema', () => {
    it('rejects deprecated trending aliases', () => {
        expect(() =>
            trendingAdsQuerySchema.parse({
                limit: '10',
                location: 'Pune',
            })
        ).toThrow(/location/i);
    });
});

describe('markAsSoldSchema', () => {
    it('accepts soldReason payload from profile sold flow', () => {
        const parsed = markAsSoldSchema.parse({
            soldReason: 'sold_outside',
        });

        expect(parsed).toEqual({
            soldReason: 'sold_outside',
        });
    });

    it('rejects unsupported soldReason values', () => {
        expect(() =>
            markAsSoldSchema.parse({
                soldReason: 'invalid_reason',
            })
        ).toThrow();
    });
});

describe('search and alert middleware boundaries versus route schemas', () => {
    const run = (validate: typeof validateSmartAlert, request: Partial<Request>) => {
        const response: Partial<Response> = {
            status: jest.fn<Response['status']>().mockReturnThis(),
            json: jest.fn<Response['json']>().mockReturnThis(),
        };
        const next = jest.fn();
        validate(request as Request, response as Response, next);
        return { response, next };
    };

    it('preserves both alert aliases and normalizes frequency, prices and radius', () => {
        const name = 'a'.repeat(50);
        const body = { alertName: ` ${name} `, criteria: { minPrice: '0' }, frequency: 'DAILY', radiusKm: '500' };
        const { next, response } = run(validateSmartAlert, { body });
        expect(next).toHaveBeenCalledTimes(1);
        expect(response.status).not.toHaveBeenCalled();
        expect(body).toEqual({ name, alertName: name, criteria: { minPrice: 0 }, frequency: 'daily', radiusKm: 500 });
    });

    it('keeps the shorter middleware name limit separate from the active create contract', () => {
        const body = { name: 'a'.repeat(51), criteria: { keywords: 'phone' } };
        expect(SmartAlertCreateSchema.parse(body).name).toBe(body.name);
        const { next, response } = run(validateSmartAlert, { body });
        expect(next).not.toHaveBeenCalled();
        expect(response.json).toHaveBeenCalledWith({
            success: false, status: 400, error: 'Alert name must be between 3 and 50 characters',
        });
    });

    it('preserves search normalization and strips Mongo operators', () => {
        const request = { query: { q: ' phone ', locationId: ` ${validObjectId} `, level: ' CITY ', $gt: '0' } };
        const { next, response } = run(validateSearchParams, request);
        expect(next).toHaveBeenCalledTimes(1);
        expect(response.status).not.toHaveBeenCalled();
        expect(request.query).toEqual({ q: 'phone', locationId: validObjectId, level: 'city' });
    });

    it('keeps ObjectId-only middleware separate from slug-capable listing queries', () => {
        const query = { locationId: 'hyderabad' };
        expect(getAdsQuerySchema.parse(query).locationId).toBe(query.locationId);
        const { next, response } = run(validateSearchParams, { query });
        expect(next).not.toHaveBeenCalled();
        expect(response.status).toHaveBeenCalledWith(400);
        expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
            error: 'locationId must be a valid ObjectId',
        }));
    });
});
