import { ApiCategoryRepository } from '../ApiCategoryRepository';
import { ApiCatalogDependentsRepository } from '../ApiCatalogDependentsRepository';
import { apiClient } from '../../../../infrastructure/api/apiClient';

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => 'test-uuid-1234'),
}));

jest.mock('../../../../infrastructure/api/apiClient', () => ({
  apiClient: {
    get: jest.fn(),
  },
}));

describe('ApiCatalogDependentsRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getBrands', () => {
    it('calls /catalog/brands with encoded categoryId and maps items', async () => {
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          data: [
            { _id: 'b1', name: 'Apple' },
            { id: 'b2', name: 'Samsung' },
          ],
        },
      });

      const brands = await ApiCatalogDependentsRepository.getBrands('cat 123');

      expect(apiClient.get).toHaveBeenCalledWith('/catalog/brands?categoryId=cat%20123');
      expect(brands).toEqual([
        { id: 'b1', name: 'Apple' },
        { id: 'b2', name: 'Samsung' },
      ]);
    });

    it('propagates outages to the dependent loader', async () => {
      (apiClient.get as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      await expect(ApiCatalogDependentsRepository.getBrands('cat1')).rejects.toThrow('Network error');
    });

    it('rejects invalid rows and failed envelopes with otherwise valid items', async () => {
      for (const data of [[{ id: 'b' }], { success: false, data: [{ id: 'b', name: 'Apple' }] }]) {
        jest.mocked(apiClient.get).mockResolvedValueOnce({ data });
        await expect(ApiCatalogDependentsRepository.getBrands('cat1')).rejects.toThrow();
      }
    });
  });

  describe('getSpareParts', () => {
    it('calls /catalog/spare-parts with encoded categoryId and maps items', async () => {
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          data: [
            { _id: 'p1', name: 'OLED Display', brand: 'Apple' },
          ],
        },
      });

      const parts = await ApiCatalogDependentsRepository.getSpareParts('cat 123');

      expect(apiClient.get).toHaveBeenCalledWith('/catalog/spare-parts?categoryId=cat%20123');
      expect(parts).toEqual([
        { id: 'p1', name: 'OLED Display', brand: 'Apple' },
      ]);
    });
  });

  it('uses the category filter and shared size ordering without duplicates', async () => {
    jest.mocked(apiClient.get).mockResolvedValueOnce({ data: { data: [
      { id: 's1', size: '15', name: 'Large' }, { id: 's2', size: '9', name: 'Small' },
      { id: 's3', size: '15', name: 'Large' },
    ] } });
    await expect(ApiCatalogDependentsRepository.getScreenSizes('cat')).resolves.toEqual(['9', '15']);
    expect(apiClient.get).toHaveBeenCalledWith('/catalog/screen-sizes', { params: { categoryId: 'cat' } });
  });

  describe('getModels', () => {
    it('calls /catalog/models with encoded brandId and maps items', async () => {
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          data: [
            { _id: 'm1', name: 'iPhone 13 Pro', categoryId: 'cat 123', brandId: { _id: 'brand 456' } },
            { id: 'm2', name: 'Wrong category', categoryId: 'other' },
            { id: 'm3', name: 'Wrong brand', brandId: 'other' },
          ],
        },
      });

      const models = await ApiCatalogDependentsRepository.getModels('brand 456', 'cat 123');

      expect(apiClient.get).toHaveBeenCalledWith('/catalog/models?brandId=brand%20456&categoryId=cat%20123');
      expect(models).toEqual([
        { id: 'm1', name: 'iPhone 13 Pro' },
      ]);
    });
  });
});

describe('ApiCategoryRepository', () => {
  const items = [{ id: 'public', _id: 'mongo', name: 'Mobile', hasScreenSizes: true }, { slug: 'parts', name: 'Parts', icon: 'Tool' }];

  it.each([items, { items }, { data: items }, { data: { items } }].map(data => ({ data })))(
    'accepts catalog response variant %# and preserves category fallback order',
    async response => {
      jest.mocked(apiClient.get).mockResolvedValueOnce(response);
      expect(await new ApiCategoryRepository().getCategories()).toEqual([
        { id: 'public', name: 'Mobile', hasScreenSizes: true, icon: undefined },
        { id: 'parts', name: 'Parts', icon: 'Tool' },
      ]);
      expect(apiClient.get).toHaveBeenLastCalledWith('/catalog/categories');
    },
  );
});
