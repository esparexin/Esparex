import { ListingExpiryService } from '../../domains/listings/application/lifecycle/ListingExpiryService';

const mockRepo = {
    updateMany: jest.fn(),
};

const mockCache = {
    invalidateAdFeedCaches: jest.fn(),
};

jest.mock('../../composition/listings', () => ({
    getListingRepository: () => mockRepo,
    getListingsCache: () => mockCache,
}));

describe('ListingExpiryService.sweepExpiredSpotlights', () => {
    it.each([0, 2])('invalidates feed only for %i modified listings', async count => {
        jest.clearAllMocks();
        const now = new Date('2026-10-09T12:00:00Z');
        mockRepo.updateMany.mockResolvedValue(count);
        await expect(ListingExpiryService.sweepExpiredSpotlights(now)).resolves.toBe(count);
        expect(mockRepo.updateMany).toHaveBeenCalledWith(
            { isSpotlight: true, spotlightExpiredBefore: now, isDeleted: false },
            { isSpotlight: false }
        );
        expect(mockCache.invalidateAdFeedCaches).toHaveBeenCalledTimes(count ? 1 : 0);
    });
});
