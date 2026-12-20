import type { CatalogOptionDTO, CatalogOptionsResponse } from '@esparex/contracts';
import type { CategoryOption } from '../domain/CategoryOption';

function options(response: CatalogOptionsResponse): CatalogOptionDTO[] {
  const payload = response && typeof response === 'object' && 'data' in response ? response.data : response;
  if (Array.isArray(payload)) return payload;
  return Array.isArray(payload?.items) ? payload.items : [];
}

export function mapCategories(response: CatalogOptionsResponse): CategoryOption[] {
  return options(response).map(({ id, _id, slug, name, icon }) => ({
    id: id || _id || slug || name,
    name,
    icon,
  }));
}

export function mapCatalogDependents(response: CatalogOptionsResponse, includeBrand = false) {
  return options(response).map(({ id, _id, name, brand }) => ({
    id: _id || id || name,
    name,
    ...(includeBrand ? { brand } : {}),
  }));
}
