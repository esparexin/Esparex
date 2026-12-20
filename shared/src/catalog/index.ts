import { CANONICAL_CATEGORY_SLUG_ALIASES, canonicalizeCategorySlug, categoryKeys, keysOverlap } from './category/normalize';
import { assignableCategoryIdSet } from './category/validate';
import { buildSlug, normalizeName } from './normalize';
import { validateCatalogName } from './common/validation';

export const CatalogFacade = {
    category: {
        normalize: { normalizeToken: buildSlug, categoryKeys, keysOverlap, CANONICAL_CATEGORY_SLUG_ALIASES, canonicalizeCategorySlug },
        validate: { assignableCategoryIdSet },
        format: { formatCategoryDisplayName: normalizeName },
    },
    brand: {
        normalize: { normalizeBrandName: normalizeName, buildBrandSlug: buildSlug },
        validate: { validateBrandName: validateCatalogName },
        format: { formatBrandDisplayName: normalizeName },
    },
    model: {
        normalize: { normalizeModelName: normalizeName, buildModelSlug: buildSlug },
        validate: { validateModelName: validateCatalogName },
        format: { formatModelDisplayName: normalizeName },
    },
    sparePart: {
        normalize: { normalizeSparePartName: normalizeName, buildSparePartSlug: buildSlug },
        validate: { validateSparePartName: validateCatalogName },
        format: { formatSparePartDisplayName: normalizeName },
    },
    serviceType: {
        normalize: { normalizeServiceTypeName: normalizeName, buildServiceTypeSlug: buildSlug },
        validate: { validateServiceTypeName: validateCatalogName },
        format: { formatServiceTypeDisplayName: normalizeName },
    },
    screenSize: {
        normalize: { normalizeScreenSizeName: normalizeName, buildScreenSizeSlug: buildSlug },
        validate: { validateScreenSizeName: validateCatalogName },
        format: { formatScreenSizeDisplayName: normalizeName },
    },
};

export { validateCatalogName, hasCatalogPollution } from './common/validation';
