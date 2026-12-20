import { createGoogleAdPlacement, updateGoogleAdPlacement } from '../../domains/monetization/application/GoogleAdsService';
import { MonetizationService } from '../../domains/monetization/application/MonetizationService';

const mockFind = jest.fn();
const mockCampaign = jest.fn();
const mockConfig = jest.fn();
jest.mock('../../models/GoogleAdPlacement', () => ({
    findOne: (query: unknown) => mockFind(query),
}));
jest.mock('../../models/AdvertisementCampaign', () => ({
    getAdvertisementCampaignModel: () => ({ findByIdAndUpdate: mockCampaign }),
    getMonetizationConfigModel: () => ({ findOneAndUpdate: mockConfig }),
}));
jest.mock('../../utils/redisCache', () => ({}));

describe('Admin advertising query boundaries', () => {
    const id = '0123456789abcdef01234567';
    beforeEach(() => jest.resetAllMocks());

    it('rejects non-string keys before looking up a placement', async () => {
        const placementKey = JSON.parse('["home"]');
        await expect(createGoogleAdPlacement({ placementKey })).rejects.toThrow();
        expect(mockFind).not.toHaveBeenCalled();
    });

    it('rejects invalid rename keys before the duplicate lookup or save', async () => {
        const save = jest.fn();
        mockFind.mockResolvedValue({ placementKey: 'original', save });
        await expect(updateGoogleAdPlacement(id, { placementKey: '' })).rejects.toThrow();
        expect(mockFind).toHaveBeenCalledTimes(1);
        expect(save).not.toHaveBeenCalled();
    });

    it('checks exact placement keys on create and rename', async () => {
        mockFind.mockResolvedValue({ placementKey: 'existing' });
        const data = { placementKey: 'new_key' };
        await expect(createGoogleAdPlacement(data)).rejects.toThrow('already exists');
        await expect(updateGoogleAdPlacement(id, data)).rejects.toThrow('is taken');
        for (const index of [1, 3]) {
            expect(mockFind).toHaveBeenNthCalledWith(index, expect.objectContaining({
                placementKey: { $eq: data.placementKey }, isDeleted: { $ne: true },
            }));
        }
    });

    it('does not pass unexpected campaign fields to storage', async () => {
        const campaign = { name: 'Test', unexpected: true };
        await expect(MonetizationService.updateCampaign(id, campaign)).rejects.toThrow();
        expect(mockCampaign).not.toHaveBeenCalled();
    });

    it('rejects non-boolean flags before updating settings', async () => {
        await expect(MonetizationService.updateMonetizationConfig({
            featureEnabled: JSON.parse('["true"]'),
        })).rejects.toThrow();
        expect(mockConfig).not.toHaveBeenCalled();
    });

    it('updates only supplied contract fields and preserves false', async () => {
        mockCampaign.mockResolvedValue(null);
        mockConfig.mockResolvedValue({ featureEnabled: false });
        await MonetizationService.updateCampaign(id, { name: 'Test' });
        await MonetizationService.updateMonetizationConfig({ featureEnabled: false });
        expect(mockCampaign).toHaveBeenCalledWith(expect.anything(), { $set: { name: 'Test' } }, { returnDocument: 'after' });
        expect(mockConfig).toHaveBeenCalledWith({}, { $set: { featureEnabled: false } }, { upsert: true, returnDocument: 'after' });
    });
});
