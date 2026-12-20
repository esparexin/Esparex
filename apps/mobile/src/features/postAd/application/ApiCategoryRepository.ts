import type { CatalogOptionsResponse } from '@esparex/contracts';
import { API_ROUTES } from '@esparex/shared';
import { apiClient } from '../../../infrastructure/api/apiClient';
import type { CategoryOption } from '../domain/CategoryOption';
import { mapCategories } from '../infrastructure/CatalogOptionMapper';
import type { ICategoryRepository } from './ICategoryRepository';

export class ApiCategoryRepository implements ICategoryRepository {
  public async getCategories(): Promise<readonly CategoryOption[]> {
    const response = await apiClient.get<CatalogOptionsResponse>(`/${API_ROUTES.USER.CATEGORIES}`);
    return mapCategories(response.data);
  }
}
