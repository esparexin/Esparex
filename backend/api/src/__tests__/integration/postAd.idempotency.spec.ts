import express, { Request, Response } from 'express';
import inject from 'light-my-request';
import mongoose from 'mongoose';
import listingRoutes from '../../routes/listingRoutes';
import { createListing } from '../../controllers/listing/createListing.controller';
import { userRepository } from '@esparex/core/domains/identity';
import { LISTING_TYPE } from '@esparex/contracts';

jest.mock('../../middleware/authMiddleware', () => ({
    protect: (_req: Request, _res: Response, next: express.NextFunction) => next(),
    extractUser: jest.fn(),
}));
jest.mock('../../controllers/listing/createListing.controller', () => ({
    createListing: jest.fn((req: Request, res: Response) => res.status(201).json({
        success: true, data: { id: 'ad-123', title: req.body.title },
    })),
    getPresignedUploadUrl: jest.fn(),
}));
jest.mock('@esparex/core/domains/identity', () => ({ userRepository: { findBusinessByUserId: jest.fn() } }));
import { IdempotencyRequest } from '@esparex/core';

jest.mock('@esparex/core/models/IdempotencyRequest', () => ({
    __esModule: true,
    default: {
        findOne: jest.fn(),
        findOneAndUpdate: jest.fn(),
        updateOne: jest.fn(),
    },
}));

type StoredIdempotency = {
    _id: mongoose.Types.ObjectId;
    userId: string;
    scope: string;
    key: string;
    requestHash: string;
    status: 'processing' | 'completed';
    responseStatus?: number;
    responseBody?: unknown;
    updatedAt: Date;
    createdAt: Date;
    expiresAt: Date;
};

const mockedIdempotencyModel = IdempotencyRequest as any;

describe('POST /api/v1/listings idempotency integration', () => {
    const userId = new mongoose.Types.ObjectId();
    const store = new Map<string, StoredIdempotency>();

    const makeStoreKey = (query: { userId: string; scope: string; key: string }) =>
        `${query.userId}:${query.scope}:${query.key}`;

    beforeEach(() => {
        store.clear();
        jest.clearAllMocks();

        mockedIdempotencyModel.findOne.mockImplementation((query: { userId: string; scope: string; key: string }) => ({
            lean: jest.fn().mockResolvedValue(store.get(makeStoreKey(query)) || null),
        }));

        mockedIdempotencyModel.findOneAndUpdate.mockImplementation(
            (
                query: { userId: string; scope: string; key: string },
                update: { $set: Record<string, unknown>; $setOnInsert: Record<string, unknown> }
            ) => ({
                lean: jest.fn().mockImplementation(async () => {
                    const key = makeStoreKey(query);
                    const existing = store.get(key);
                    const now = new Date();
                    const merged: StoredIdempotency = {
                        _id: existing?._id || new mongoose.Types.ObjectId(),
                        userId: query.userId,
                        scope: query.scope,
                        key: query.key,
                        requestHash: String(update.$set.requestHash),
                        status: 'processing',
                        responseStatus: undefined,
                        responseBody: undefined,
                        createdAt: existing?.createdAt || now,
                        updatedAt: now,
                        expiresAt: new Date(update.$set.expiresAt as string),
                    };
                    store.set(key, merged);
                    return merged;
                }),
            })
        );

        mockedIdempotencyModel.updateOne.mockImplementation(
            async (
                query: { _id: mongoose.Types.ObjectId },
                update: { $set: Record<string, unknown> }
            ) => {
                for (const [key, record] of store.entries()) {
                    if (record._id.toString() === query._id.toString()) {
                        store.set(key, {
                            ...record,
                            status: 'completed',
                            responseStatus: update.$set.responseStatus as number,
                            responseBody: update.$set.responseBody,
                            updatedAt: new Date(),
                        });
                    }
                }
                return { acknowledged: true };
            }
        );
    });

    it('replays same response for duplicate body and blocks key reuse on different body', async () => {
        const app = express();
        app.use(express.json());
        app.use((req: Request, _res: Response, next) => {
            req.user = { _id: userId } as Request['user'];
            next();
        });
        app.use('/api/v1/listings', listingRoutes);
        const location = { locationId: String(userId), city: 'Guntur', state: 'Andhra Pradesh',
            coordinates: { type: 'Point', coordinates: [80.4, 16.3] } };
        const payload = {
            title: 'MacBook Pro 16', price: 450, categoryId: String(userId), location,
            description: 'Laptop repairs and onsite battery replacement service.',
            images: ['https://example.org/image.jpg'],
            listingType: LISTING_TYPE.SERVICE, serviceTypeIds: [String(userId)],
        };
        jest.mocked(userRepository.findBusinessByUserId).mockResolvedValue({
            status: 'live', location,
        } as Awaited<ReturnType<typeof userRepository.findBusinessByUserId>>);

        const key = '8ba69444-0188-49df-b4b7-3af2e82eb296';

        const firstResponse = await inject(app, {
            method: 'POST',
            url: '/api/v1/listings',
            headers: { 'Idempotency-Key': key },
            payload,
        });
        expect(firstResponse.statusCode).toBe(201);
        expect(firstResponse.json()).toMatchObject({
            success: true,
            data: { id: 'ad-123', title: 'MacBook Pro 16' },
        });

        await new Promise((resolve) => setImmediate(resolve));

        const secondResponse = await inject(app, {
            method: 'POST',
            url: '/api/v1/listings',
            headers: { 'Idempotency-Key': key },
            payload,
        });
        expect(secondResponse.statusCode).toBe(201);
        expect(secondResponse.json()).toEqual(firstResponse.json());

        const conflictResponse = await inject(app, {
            method: 'POST',
            url: '/api/v1/listings',
            headers: { 'Idempotency-Key': key },
            payload: { ...payload, title: 'Different payload' },
        });
        expect(createListing).toHaveBeenCalledTimes(1);
        expect(conflictResponse.statusCode).toBe(409);
        expect(conflictResponse.json()).toMatchObject({
            success: false,
            code: 'IDEMPOTENCY_KEY_REUSED',
            conflictType: 'IDEMPOTENCY',
            idempotencyKey: key,
        });
    });
});
