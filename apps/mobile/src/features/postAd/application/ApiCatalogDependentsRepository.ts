import { catalogResponseSchemas, catalogRows, normalizeScreenSizeOptions, responseData } from '@esparex/contracts';
import { API_ROUTES } from '@esparex/shared';
import { apiClient } from '../../../infrastructure/api/apiClient';
import type { CategoryOption } from '../domain/CategoryOption';
import { mapCatalogDependents } from '../infrastructure/CatalogOptionMapper';

export type CatalogBrand = Pick<CategoryOption, 'id' | 'name'>;
export type CatalogModel = CatalogBrand;
export type CatalogSparePart = CatalogBrand & { brand?: string };

export class ApiCatalogDependentsRepository {
  private static async fetchOptions(path: string, model: 'Brand' | 'Model' | 'SparePart', categoryId: string, brandId?: string) {
    const { data } = await apiClient.get<unknown>(`/${path}`);
    const items = catalogRows(catalogResponseSchemas[model], responseData(data));
    const matching = items.filter(item => {
      const id = (ref: string | { id: string }) => typeof ref === 'string' ? ref : ref.id;
      return (!item.categoryId || id(item.categoryId) === categoryId)
        && (!item.categoryIds || item.categoryIds.some(ref => id(ref) === categoryId))
        && (!brandId || !item.brandId || id(item.brandId) === brandId);
    });
    return mapCatalogDependents(matching, model === 'SparePart');
  }

  public static getBrands(categoryId: string): Promise<CatalogBrand[]> {
    return this.fetchOptions(`${API_ROUTES.USER.BRANDS_BASE}?categoryId=${encodeURIComponent(categoryId)}`, 'Brand', categoryId);
  }

  public static getSpareParts(categoryId: string): Promise<CatalogSparePart[]> {
    return this.fetchOptions(API_ROUTES.USER.SPARE_PARTS(encodeURIComponent(categoryId)), 'SparePart', categoryId);
  }

  public static async getScreenSizes(categoryId: string) {
    const { data } = await apiClient.get<unknown>('/' + API_ROUTES.USER.SCREEN_SIZES, { params: { categoryId } });
    return normalizeScreenSizeOptions(catalogRows(catalogResponseSchemas.ScreenSize, responseData(data)));
  }

  public static getModels(brandId: string, categoryId: string): Promise<CatalogModel[]> {
    return this.fetchOptions(`${API_ROUTES.USER.MODELS_BASE}?brandId=${encodeURIComponent(brandId)}&categoryId=${encodeURIComponent(categoryId)}`, 'Model', categoryId, brandId);
  }
}
