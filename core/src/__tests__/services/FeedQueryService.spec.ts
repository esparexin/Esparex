import mongoose from 'mongoose';

const mockFindWithLimit = jest.fn();
const mockFindWithinRadius = jest.fn();
const mockListingRepository = {
    findWithLimit: mockFindWithLimit,
    findWithinRadius: mockFindWithinRadius,
};

jest.mock('../../composition/listings', () => ({
    getListingRepository: () => mockListingRepository,
}));

const mockResolveCanonical = jest.fn();
jest.mock('../../domains/location/application/LocationQueryService', () => ({
    resolveCanonicalLocationForQuery: (...args: unknown[]) => mockResolveCanonical(...args),
}));

const mockBoostRows = jest.fn();
jest.mock('../../models/Boost', () => ({
    find: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                    lean: () => mockBoostRows(),
                }),
            }),
        }),
    }),
}));

const mockFindCategory = jest.fn();
jest.mock('../../composition/catalog', () => ({
    getCategoryRepository: () => ({ findIdBySlugOrName: mockFindCategory }),
}));

jest.mock('../../models/AdMetrics', () => ({
    find: () => ({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([]),
    }),
}));

import { getTrendingAds } from '../../domains/discovery/application/services/TrendingService';
import { buildHomeFeed } from '../../domains/discovery/application/services/feed/FeedQueryService';

beforeEach(() => {
    mockBoostRows.mockResolvedValue([]);
});

describe('FeedQueryService - Country Level Query Guard', () => {
    const validObjectId = new mongoose.Types.ObjectId().toString();

    beforeEach(() => {
        jest.clearAllMocks();
        mockFindWithLimit.mockResolvedValue([]);
        mockFindWithinRadius.mockResolvedValue([]);
        mockResolveCanonical.mockResolvedValue(null);
    });

    it.each([false, true])('avoids an unfiltered promotion query with no boosts (geo=%s)', async geo => {
        const find = geo ? mockFindWithinRadius : mockFindWithLimit;
        const rows = Array.from({ length: 4 }, () => ({ id: String(new mongoose.Types.ObjectId()), createdAt: new Date() }));
        find.mockResolvedValueOnce([]).mockResolvedValue(rows);
        const feed = await buildHomeFeed(geo ? { lat: 17, lng: 78 } : {}, 12, null);
        expect(find).toHaveBeenCalledTimes(2);
        expect(feed.ads).toHaveLength(rows.length);
        expect(feed.ads.every(ad => !ad.isBoosted)).toBe(true);
    });

    it('keeps paid candidates separate from organic listings', async () => {
        const entityId = new mongoose.Types.ObjectId();
        mockBoostRows.mockResolvedValueOnce([{ entityId }]);
        mockFindWithLimit.mockResolvedValueOnce([]).mockResolvedValueOnce([
            { id: String(entityId), createdAt: new Date() },
        ]);
        const feed = await buildHomeFeed({}, 12, null);
        expect(mockFindWithLimit).toHaveBeenCalledTimes(3);
        expect(mockFindWithLimit.mock.calls[1][0].ids).toEqual([String(entityId)]);
        expect(mockFindWithLimit.mock.calls[2][0].idsNotIn).toEqual([String(entityId)]);
        expect(feed.ads).toEqual([expect.objectContaining({ id: String(entityId), isBoosted: true })]);
    });

    it('does not set locationId filter when input.level is country', async () => {
        mockFindWithLimit.mockResolvedValue([
            { id: 'ad-1', title: 'Ad 1', createdAt: new Date() },
            { id: 'ad-2', title: 'Ad 2', createdAt: new Date() },
            { id: 'ad-3', title: 'Ad 3', createdAt: new Date() },
            { id: 'ad-4', title: 'Ad 4', createdAt: new Date() },
        ]);

        await buildHomeFeed(
            {
                locationId: validObjectId,
                level: 'country',
            },
            12,
            null
        );

        expect(mockFindWithLimit).toHaveBeenCalled();
        const calledFilter = (mockFindWithLimit.mock.calls[0] as Record<string, unknown>[])[0];
        expect(calledFilter.locationId).toBeUndefined();
    });

    it('does not set locationId filter when canonical location resolves to country level', async () => {
        mockResolveCanonical.mockResolvedValue({
            level: 'country',
            name: 'India',
        });

        mockFindWithLimit.mockResolvedValue([
            { id: 'ad-1', title: 'Ad 1', createdAt: new Date() },
            { id: 'ad-2', title: 'Ad 2', createdAt: new Date() },
            { id: 'ad-3', title: 'Ad 3', createdAt: new Date() },
            { id: 'ad-4', title: 'Ad 4', createdAt: new Date() },
        ]);

        await buildHomeFeed(
            {
                locationId: validObjectId,
            },
            12,
            null
        );

        expect(mockFindWithLimit).toHaveBeenCalled();
        const calledFilter = (mockFindWithLimit.mock.calls[0] as Record<string, unknown>[])[0];
        expect(calledFilter.locationId).toBeUndefined();
    });

    it('sets locationId filter when level is city', async () => {
        mockResolveCanonical.mockResolvedValue({
            level: 'city',
            name: 'Hyderabad',
        });

        mockFindWithLimit.mockResolvedValue([
            { id: 'ad-1', title: 'Ad 1', createdAt: new Date() },
            { id: 'ad-2', title: 'Ad 2', createdAt: new Date() },
            { id: 'ad-3', title: 'Ad 3', createdAt: new Date() },
            { id: 'ad-4', title: 'Ad 4', createdAt: new Date() },
        ]);

        await buildHomeFeed(
            {
                locationId: validObjectId,
                level: 'city',
            },
            12,
            null
        );

        expect(mockFindWithLimit).toHaveBeenCalled();
        const calledFilter = (mockFindWithLimit.mock.calls[0] as Record<string, unknown>[])[0];
        expect(calledFilter.locationId).toBe(validObjectId);
    });
});

describe('FeedQueryService - Listing Type & Location Flow Protection', () => {
    const validObjectId = new mongoose.Types.ObjectId().toString();

    beforeEach(() => {
        jest.clearAllMocks();
        mockFindWithLimit.mockResolvedValue([
            { id: 'item-1', title: 'Item 1', listingType: 'ad', createdAt: new Date() },
            { id: 'item-2', title: 'Item 2', listingType: 'service', createdAt: new Date() },
            { id: 'item-3', title: 'Item 3', listingType: 'spare_part', createdAt: new Date() },
            { id: 'item-4', title: 'Item 4', listingType: 'ad', createdAt: new Date() },
        ]);
        mockFindWithinRadius.mockResolvedValue([]);
        mockResolveCanonical.mockResolvedValue(null);
    });

    it.each([
        ['country', 'all', undefined, undefined],
        ['country', 'ad', undefined, 'ad'],
        ['country', 'service', undefined, 'service'],
        ['country', 'spare_part', undefined, 'spare_part'],
        ['city', 'all', validObjectId, undefined],
        ['city', 'service', validObjectId, 'service'],
        ['city', 'spare_part', validObjectId, 'spare_part'],
    ] as const)('%s + %s applies the expected geographic and listing filters', async (
        level, listingType, expectedLocation, expectedType
    ) => {
        await buildHomeFeed({ locationId: validObjectId, level, listingType }, 12, null);

        expect(mockFindWithLimit).toHaveBeenCalled();
        const calledFilter = (mockFindWithLimit.mock.calls[0] as Record<string, unknown>[])[0];
        expect(calledFilter.locationId).toBe(expectedLocation);
        expect(calledFilter.listingType).toBe(expectedType);
    });
});

describe('Discovery category filters', () => {
    const categoryId = new mongoose.Types.ObjectId().toString();

    beforeEach(() => {
        jest.clearAllMocks();
        mockFindWithLimit.mockResolvedValue([]);
        mockFindCategory.mockResolvedValue(categoryId);
    });

    it.each(['home', 'trending'])('%s resolves a name through the category repository', async (feed) => {
        const input = { category: 'Phones' };
        if (feed === 'home') await buildHomeFeed(input, 12, null);
        else await getTrendingAds(input);

        expect(mockFindCategory).toHaveBeenCalledWith('Phones');
        expect(mockFindWithLimit.mock.calls[0][0].categoryId).toBe(categoryId);
    });

    it('keeps the explicit trimmed home category instead of looking up the name', async () => {
        await buildHomeFeed({ categoryId: ' preferred ', category: 'Phones' }, 12, null);
        expect(mockFindCategory).not.toHaveBeenCalled();
        expect(mockFindWithLimit.mock.calls[0][0].categoryId).toBe('preferred');
    });

    it('accepts an object ID in the trending category field without a name lookup', async () => {
        await getTrendingAds({ category: categoryId });
        expect(mockFindCategory).not.toHaveBeenCalled();
        expect(mockFindWithLimit.mock.calls[0][0].categoryId).toBe(categoryId);
    });
});
