import {
    AdCreationService, BRAND_ID, LISTING_TYPE, makeContext, makeData, mockNormalizeLocation,
    mockProcessImages, mockSparePartModelFind,
} from './AdCreationService.fixtures';
import { createAdSchema, updateAdSchema } from '../../validators/ad.validator';

const location = {
    locationId: BRAND_ID, city: 'Guntur', state: 'Andhra Pradesh',
    coordinates: { type: 'Point', coordinates: [80.4, 16.3] },
};
const business = { _id: BRAND_ID, status: 'live', location };

describe('business listing lifecycle', () => {
    it('keeps standard ad requirements and does not inject free status on patch', () => {
        expect(createAdSchema.safeParse(makeData({ location })).success).toBe(false);
        expect(updateAdSchema.parse({ title: 'Replacement phone battery' })).toEqual({ title: 'Replacement phone battery' });
    });

    it.each([LISTING_TYPE.SERVICE, LISTING_TYPE.SPARE_PART])('creates then edits %s without resending locked fields', async listingType => {
        mockNormalizeLocation.mockResolvedValue(location);
        mockProcessImages.mockResolvedValue([{ url: 'https://s3/img-1.jpg' }]);
        mockSparePartModelFind().select().lean.mockResolvedValue([{ _id: BRAND_ID }]);
        const input = createAdSchema.parse(makeData({
            listingType, location: { ...location, city: 'Other' },
            ...(listingType === LISTING_TYPE.SERVICE ? { serviceTypeIds: [BRAND_ID] } : { sparePartId: BRAND_ID }),
        }));
        const created = await AdCreationService.preparePayload(input, makeContext({ business }));
        expect(mockNormalizeLocation).toHaveBeenCalledWith(location, { requireLocationId: true });
        expect(created).toMatchObject({ businessId: BRAND_ID, sellerType: 'business', price: input.price });
        const patch = updateAdSchema.parse({ price: 850 });
        const stored = { ...created, listingType };
        const changed = await AdCreationService.preparePayload(patch, makeContext(), true, stored);
        expect(changed).toEqual(expect.objectContaining({ price: 850 }));
        expect(changed).not.toHaveProperty('location');
        expect(changed).not.toHaveProperty('listingType');
        if (listingType === LISTING_TYPE.SERVICE) expect(changed.priceMin).toBe(850);
    });
});
