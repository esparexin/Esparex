const mockGetOwnerListings = jest.fn();
const mockSendSuccessResponse = jest.fn();
const mockSendErrorResponse = jest.fn();
const mockRunSweep = jest.fn().mockResolvedValue(undefined);
const mockLogger = {
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn(),
};

jest.mock('@esparex/core', () => ({
    ...jest.requireActual('@esparex/core'),
    AdAggregationService: {
        getOwnerListings: (...args: unknown[]) => mockGetOwnerListings(...args),
    },
    ListingExpiryService: {
        runSweep: (...args: unknown[]) => mockRunSweep(...args),
    },
    getStatusMatchCriteria: (s: string) => ({ $in: [s] }),
    logger: mockLogger,
}));

jest.mock('../../utils/respond', () => ({
    sendSuccessResponse: mockSendSuccessResponse,
}));

jest.mock('../../utils/errorResponse', () => ({
    sendErrorResponse: mockSendErrorResponse,
}));

import type { Request, Response } from 'express';
import { getMyListings } from '../../controllers/listing/stats.controller';

describe('stats.controller getMyListings', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('delegates to AdAggregationService.getOwnerListings with correct query and pagination', async () => {
        const mockResult = {
            items: [{ id: 'listing-1', title: 'Phone' }],
            total: 1
        };
        mockGetOwnerListings.mockResolvedValue(mockResult);

        const req = {
            user: { _id: 'seller-1' },
            query: { type: 'ad', status: 'live', page: '2', limit: '5' },
        } as any;
        const res = {} as any;

        await getMyListings(req, res);

        expect(mockGetOwnerListings).toHaveBeenCalledWith(
            expect.objectContaining({
                sellerId: 'seller-1',
                isDeleted: { $ne: true },
                status: expect.any(Object), // statusQueryMapper result
            }),
            2,
            5
        );

        expect(mockSendSuccessResponse).toHaveBeenCalledWith(
            res,
            {
                items: mockResult.items,
                pagination: {
                    total: 1,
                    page: 2,
                    limit: 5,
                    hasMore: false,
                },
            },
            { schema: expect.anything() }
        );
        const [, data, { schema }] = mockSendSuccessResponse.mock.calls[0];
        const envelope = { success: true, data, error: null, meta: { timestamp: new Date().toISOString(), path: "/my" } };
        expect(schema.parse(envelope).data).toEqual(data);
        expect(() => schema.parse({ ...envelope, data: { items: data.items } })).toThrow();
    });

    it('logs the failure before returning a 500 response', async () => {
        const failure = new Error('Database disconnected');
        mockGetOwnerListings.mockRejectedValue(failure);

        const req = {
            user: { _id: 'seller-9', toString: () => 'seller-9' },
            query: { type: 'ad', status: 'live' },
        } as any;
        const res = {} as any;

        await getMyListings(req, res);

        expect(mockLogger.error).toHaveBeenCalledWith(
            'Failed to fetch owner listings',
            { error: failure }
        );
        expect(mockSendErrorResponse).toHaveBeenCalledWith(req, res, 500, 'Failed to fetch your listings');
    });
});

