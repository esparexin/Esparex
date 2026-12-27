import { savedAdsResponseSchema, savedAdMutationSchema } from '@esparex/contracts';
import { respond } from '../utils/respond';

describe('Listing Contract & Schema Compatibility', () => {
    it('verifies that projected response satisfies Listing interface fields', () => {
        const sampleListing = {
            id: '507f1f77bcf86cd799439011',
            title: 'Samsung Galaxy S22 Ultra 256GB',
            price: 45000,
            images: ['https://s3.amazonaws.com/esparex/sample.jpg'],
            listingType: 'ad',
            location: { city: 'Mumbai', state: 'Maharashtra' },
            sellerId: 'user-99',
            status: 'live',
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        const page = respond({
            success: true,
            data: [{ ...sampleListing, _savedAt: sampleListing.createdAt, brandId: null, isSpotlight: false }],
            pagination: { page: 1, limit: 20, total: 1, hasMore: false },
        }, savedAdsResponseSchema);
        expect(page.data[0]).toMatchObject({
            id: sampleListing.id, _savedAt: sampleListing.createdAt.toISOString(), isSpotlight: false,
        });
        expect(page.data[0]).not.toHaveProperty('brandId');
        expect(() => respond({ ...page, data: [{ ...sampleListing, _savedAt: 'invalid' }] },
            savedAdsResponseSchema)).toThrow();
    });

    it('allows missing listings but rejects malformed pages and failed receipts', () => {
        const page = { success: true, data: [], pagination: { page: 1, limit: 1, total: 2, hasMore: true } };
        expect(respond(page, savedAdsResponseSchema)).toEqual(page);
        expect(() => respond({ ...page, pagination: { ...page.pagination, hasMore: false } },
            savedAdsResponseSchema)).toThrow();
        expect(() => respond({ ...page, data: [{ title: 'Missing ID' }] }, savedAdsResponseSchema)).toThrow();
        expect(() => respond({ success: false }, savedAdMutationSchema)).toThrow();
    });
});
