import { catalogRows, legacyCategoryOption, responseData, type CatalogOptionDTO } from '@esparex/contracts';
import type { CategoryOption } from '../domain/CategoryOption';

export function mapCategories(response: unknown): CategoryOption[] {
  return catalogRows(legacyCategoryOption, responseData(response)).map(({ id, name, icon }) => ({ id, name, icon }));
}

export function mapCatalogDependents(items: (CatalogOptionDTO & { id: string })[], includeBrand = false) {
  return items.map(({ id, name, brand }) => ({
    id,
    name,
    ...(includeBrand ? { brand } : {}),
  }));
}
