// Esparex Shared Package Entry Point
// Export common schemas, enums, constants and utilities

// CONSTANTS: only bannedWords remains exclusively in @esparex/shared (business logic)
// adLimits, fieldLimits, adminNotificationTargets, mobileVisibility constants,
// locationEvents, notificationRetention are all now in @esparex/contracts above.
export * from './constants/bannedWords';
export * from './constants/legal';
// normalizeMobileVisibility is a utility function — not in contracts, stays here
export { normalizeMobileVisibility } from './constants/mobileVisibility';

// UTILS (remain in @esparex/shared)
export * from './utils/formatters';
export { scheduleSearch } from './utils/searchDebounce';
export * from './utils/statusNormalization';
export * from './utils/userStatus';
export * from './utils/securityPatterns';
export * from './utils/phoneDetection';
export * from './utils/roleNormalization';
export * from './utils/resolveCategoryId';
// geoUtils — radius constants are now in @esparex/contracts; export only utility functions
export type { GeoJSONPoint } from './utils/geoUtils';
export {
    DEFAULT_INDIA_COORDINATES,
    haversineDistance,
    isValidLongitude, isValidLatitude, isNonZeroLngLat, isValidLngLat,
    hasValidCoordinateArray, isValidGeoPoint, normalizeGeoPoint,
    getLatitude, getLongitude, hasCoordinates, createPoint, toCanonicalGeoPoint
} from './utils/geoUtils';
export { formatCoordinateLabel } from './utils/geoDisplay';
export {
    LOCATION_LEVELS,
    normalizeLocationLevel,
    normalizeLocationNameForSearch,
    buildLocationSlug
} from './utils/locationPrimitives';
export * from './utils/textValidatorTypes';
export * from './utils/textValidatorChecks';
export * from './utils/textValidator';
export * from './utils/planEntitlements';
// listingUtils functions
export { sanitizeMongoObjectId, normalizeObjectIdLike } from './validators/mongo';
export * from './listingUtils/imageUtils';
export * from './listingUtils/savedAds';

export * from './location';
export { adaptLocationInput } from './location/location.normalize';

export { CatalogFacade, validateCatalogName, hasCatalogPollution } from './catalog';
export {
    type CatalogValidator,
    CharacterValidator,
    LengthValidator,
    SpamValidator,
    ReservedWordValidator,
    assertCleanCatalogText,
} from './catalog/common/validation';



// POPUP (remain in @esparex/shared)
export * from './popup/popupCore';
export * from './popup/popupEvents';
export * from './popup/popupQueue';
export * from './popup/notify';

// API ROUTE CONSTANTS (remain in @esparex/shared — not wire types)
export * from './routes/api/basePaths';
export * from './routes/api/userRoutes';
export * from './routes/api/adminRoutes';
export * from './routes/api/resourceNames';
// Note: chat.contracts migrated to @esparex/contracts — covered by export * above

// OBSERVABILITY (remain in @esparex/shared)
export * from './observability/trace';
export * from './observability/types';
export { getLogger } from './observability/index';
export { createUniversalLogger } from './observability/logger';

// HOOKS (remain in @esparex/shared)
export * from './hooks';

// STATE MACHINES
export * from './stateMachines';

// ENTITLEMENT REGISTRY
export * from './entitlements/entitlementRegistry';
