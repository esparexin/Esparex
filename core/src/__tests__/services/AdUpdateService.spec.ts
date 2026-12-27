import mongoose from 'mongoose';
import { LISTING_STATUS } from '@esparex/contracts';
import { AdContext } from '../../types/ad.types';

jest.setTimeout(30000);

const mockRepo = { findOne: jest.fn(), updateOne: jest.fn(), count: jest.fn().mockResolvedValue(0) };

jest.mock('@esparex/core/composition/listings', () => ({
    getListingRepository: () => mockRepo,
    getListingUnitOfWork: jest.fn().mockReturnValue({
        executeTransaction: jest.fn().mockImplementation((work) => work('mock-session'))
    }),
    getListingsCache: jest.fn().mockReturnValue({
        invalidateAdFeedCaches: jest.fn().mockResolvedValue(undefined),
        invalidatePublicAdCache: jest.fn().mockResolvedValue(undefined)
    })
}));

jest.mock('@esparex/core/models/Ad', () => ({
    __esModule: true,
    default: {
        findById: jest.fn(),
        findByIdAndUpdate: jest.fn(),
    },
}));

jest.mock('@esparex/core/models/User', () => ({
    __esModule: true,
    default: {
        findById: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue({ isSuspended: false }),
            }),
        }),
    },
}));

jest.mock('@esparex/core/models/SavedAd', () => ({
    __esModule: true,
    default: {
        find: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue([]),
            }),
        }),
    },
}));

jest.mock('../../config/db', () => ({
    getUserConnection: jest.fn().mockReturnValue({
        models: {},
        model: jest.fn(),
        startSession: jest.fn().mockResolvedValue({
            withTransaction: jest.fn().mockImplementation((cb) => cb()),
            endSession: jest.fn(),
        }),
    }),
    getAdminConnection: jest.fn().mockReturnValue({
        models: {},
        model: jest.fn(),
        startSession: jest.fn().mockResolvedValue({
            withTransaction: jest.fn().mockImplementation((cb) => cb()),
            endSession: jest.fn(),
        }),
    }),
}));

jest.mock('../../domains/listings/application/ad/AdCreationService', () => ({
    AdCreationService: {
        preparePayload: jest.fn().mockImplementation((data) => Promise.resolve(data)),
    },
}));

jest.mock('../../domains/listings/application/lifecycle/StatusMutationService', () => ({
    mutateStatus: jest.fn(),
}));

jest.mock('../../queues/imageQueue', () => ({
    enqueueImageOptimization: jest.fn().mockResolvedValue(undefined),
}));

import { dispatchStatusMutationEvents } from '../../domains/listings/application/lifecycle/StatusMutationEvents';
import * as StatusMutationService from '../../domains/listings/application/lifecycle/StatusMutationService';
import { updateAdLogic } from '../../domains/listings/application/ad/AdUpdateService';
import { updateAdTransactional } from '../../domains/listings/application/mutations/AdMutationService';
import { getListingsCache, getListingUnitOfWork } from '../../composition/listings';

describe('AdUpdateService', () => {
    let mockAd: ReturnType<typeof createAdFixture>;
    let context: AdContext;
    const mockId = new mongoose.Types.ObjectId().toString();

    const createAdFixture = () => ({
        _id: mockId,
        sellerId: 'user-123',
        title: 'Old Title',
        description: 'Old Description',
        price: 1000,
        images: ['img1.jpg', 'img2.jpg'],
        status: 'live',
        toObject: jest.fn().mockReturnValue({
            title: 'Old Title',
            description: 'Old Description',
            price: 1000,
            images: ['img1.jpg', 'img2.jpg'],
        }),
    });

    beforeEach(() => {
        jest.clearAllMocks();
        mockAd = createAdFixture();
        context = {
            actor: 'USER',
            sellerId: 'user-123',
            authUserId: 'user-123',
        } as AdContext;

        mockRepo.updateOne.mockResolvedValue({
            ...mockAd,
            toObject: jest.fn().mockReturnValue({ ...mockAd }),
        });
        mockRepo.findOne.mockResolvedValue(mockAd);
    });

    it('invalidates search and detail after a committed patch, never on rollback', async () => {
        const options = { adId: mockId, patch: { price: 1000 }, context };
        const cache = getListingsCache();
        jest.mocked(getListingUnitOfWork().executeTransaction).mockRejectedValueOnce(new Error('rollback'));
        await expect(updateAdTransactional(options)).rejects.toThrow('rollback');
        expect(cache.invalidateAdFeedCaches).not.toHaveBeenCalled();
        expect(cache.invalidatePublicAdCache).not.toHaveBeenCalled();
        await updateAdTransactional(options);
        expect(cache.invalidateAdFeedCaches).toHaveBeenCalledTimes(1);
        expect(cache.invalidatePublicAdCache).toHaveBeenCalledWith(mockId);
    });

    it('keeps the committed result when the cache provider rejects', async () => {
        const cache = getListingsCache();
        jest.mocked(cache.invalidateAdFeedCaches).mockRejectedValueOnce(new Error('offline'));
        const result = await updateAdTransactional({ adId: mockId, patch: { price: 1000 }, context });
        expect(result).toMatchObject({ title: mockAd.title });
        expect(cache.invalidatePublicAdCache).toHaveBeenCalledWith(mockId);
    });

    it.each(['soft_delete', 'moderation_reject'])('invalidates %s only at the transaction boundary', async action => {
        const event = {
            domain: 'ad', entityId: mockId, fromStatus: LISTING_STATUS.LIVE,
            toStatus: action === 'soft_delete' ? 'deactivated' : 'rejected',
            actor: { type: 'admin' as const, id: 'moderator' }, metadata: { action },
        };
        const cache = getListingsCache();
        await dispatchStatusMutationEvents({ ...event, hasOuterTransaction: true });
        expect(cache.invalidateAdFeedCaches).not.toHaveBeenCalled();
        await dispatchStatusMutationEvents({ ...event, hasOuterTransaction: false });
        expect(cache.invalidateAdFeedCaches).toHaveBeenCalledTimes(1);
        expect(cache.invalidatePublicAdCache).toHaveBeenCalledWith(mockId);
    });

    describe('updateAdLogic', () => {
        it('should perform a non-sensitive update without status change', async () => {
            const updateData = { price: 1000 }; // Same price
            
            const result = await updateAdLogic(mockId, updateData, context);

            expect(result).toBeDefined();
            expect(StatusMutationService.mutateStatus).not.toHaveBeenCalled();
            expect(mockRepo.updateOne).toHaveBeenCalled();
        });

        it('should trigger re-review (PENDING status) for sensitive title change', async () => {
            const updateData = { title: 'New Title' };
            
            mockRepo.updateOne.mockResolvedValue({
                ...mockAd,
                title: 'New Title',
                toObject: jest.fn().mockReturnValue({ ...mockAd, title: 'New Title' }),
            });

            await updateAdLogic(mockId, updateData, context);

            expect(StatusMutationService.mutateStatus).toHaveBeenCalledWith(
                expect.objectContaining({
                    toStatus: LISTING_STATUS.PENDING,
                    reason: expect.stringContaining('review after edit'),
                })
            );
        });

        it('should trigger re-review for image changes', async () => {
            const updateData = { images: ['img1.jpg', 'img3.jpg'] }; // Changed img2 to img3
            
            mockRepo.updateOne.mockResolvedValue({
                ...mockAd,
                images: ['img1.jpg', 'img3.jpg'],
                toObject: jest.fn().mockReturnValue({ ...mockAd, images: ['img1.jpg', 'img3.jpg'] }),
            });

            await updateAdLogic(mockId, updateData, context);

            expect(StatusMutationService.mutateStatus).toHaveBeenCalled();
        });

        it('should trigger re-review for sensitive price change and detect price drop', async () => {
            const updateData = { price: 800 }; // Dropped from 1000
            
            mockRepo.updateOne.mockResolvedValue({
                ...mockAd,
                price: 800,
                toObject: jest.fn().mockReturnValue({ ...mockAd, price: 800 }),
            });

            await updateAdLogic(mockId, updateData, context);

            expect(StatusMutationService.mutateStatus).toHaveBeenCalled();
        });

        it('should prevent editing SOLD listings', async () => {
            mockAd.status = 'sold';
            
            await expect(updateAdLogic(mockId, { title: 'New' }, context))
                .rejects.toThrow('This ad can no longer be edited');
        });

        it('should prevent editing other users listings', async () => {
            context.sellerId = 'wrong-user';
            
            await expect(updateAdLogic(mockId, { title: 'New' }, context))
                .rejects.toThrow('Unauthorized');
        });
    });
});
