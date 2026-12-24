import { LISTING_TYPE, catalogRows, legacyCategoryOption, responseData, type CatalogOptionDTO } from '@esparex/contracts';
import type { CategoryOption } from '../domain/CategoryOption';

export function mapCategories(response: unknown): CategoryOption[] {
  return catalogRows(legacyCategoryOption, responseData(response))
    .filter(item => !item.listingType?.length || item.listingType.includes(LISTING_TYPE.AD))
    .map(({ id, name, icon, hasScreenSizes }) => ({ id, name, icon, hasScreenSizes }));
}

export function mapCatalogDependents(items: (CatalogOptionDTO & { id: string })[], includeBrand = false) {
  return items.map(({ id, name, brand }) => ({
    id,
    name,
    ...(includeBrand ? { brand } : {}),
  }));
}
