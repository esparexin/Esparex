import type { CatalogOptionsResponse } from '@esparex/contracts';
import { API_ROUTES } from '@esparex/shared';
import { apiClient } from '../../../infrastructure/api/apiClient';
import type { CategoryOption } from '../domain/CategoryOption';
import { mapCatalogDependents } from '../infrastructure/CatalogOptionMapper';

export type CatalogBrand = Pick<CategoryOption, 'id' | 'name'>;
export type CatalogModel = CatalogBrand;
export type CatalogSparePart = CatalogBrand & { brand?: string };

export class ApiCatalogDependentsRepository {
  private static async fetchOptions(path: string, includeBrand = false) {
    try {
      const response = await apiClient.get<CatalogOptionsResponse>(`/${path}`);
      return mapCatalogDependents(Array.isArray(response) ? response : response.data, includeBrand);
    } catch {
      // Dependent pickers remain empty when the catalog is unavailable.
      return [];
    }
  }

  public static getBrands(categoryId: string): Promise<CatalogBrand[]> {
    return this.fetchOptions(`${API_ROUTES.USER.BRANDS_BASE}?categoryId=${encodeURIComponent(categoryId)}`);
  }

  public static getSpareParts(categoryId: string): Promise<CatalogSparePart[]> {
    return this.fetchOptions(API_ROUTES.USER.SPARE_PARTS(encodeURIComponent(categoryId)), true);
  }

  public static getModels(brandId: string): Promise<CatalogModel[]> {
    return this.fetchOptions(`${API_ROUTES.USER.MODELS_BASE}?brandId=${encodeURIComponent(brandId)}`);
  }
}
