import { logger } from '../../../../../domains/listings/application/ad/_shared/adServiceBase';
import type { AdFilters } from '../../../../../domains/listings/application/ad/_shared/adServiceBase';
import { resolveCanonicalLocationForQuery } from '../../../../../services/location/LocationQueryService';

export async function enrichLocationFilters(effectiveFilters: AdFilters) {
    if (effectiveFilters.locationId && !effectiveFilters.lat && !effectiveFilters.lng && !effectiveFilters.coordinates) {
        try {
            const canonicalLocation = await resolveCanonicalLocationForQuery(effectiveFilters.locationId);
            if (canonicalLocation) {
                if (canonicalLocation.lat !== undefined && canonicalLocation.lng !== undefined) {
                    effectiveFilters.lat = canonicalLocation.lat;
                    effectiveFilters.lng = canonicalLocation.lng;
                }
                if (!effectiveFilters.state && canonicalLocation.state && canonicalLocation.level !== 'country' && canonicalLocation.state.toLowerCase() !== 'india') {
                    effectiveFilters.state = canonicalLocation.state;
                }
                if (!effectiveFilters.level && canonicalLocation.level) {
                    effectiveFilters.level = canonicalLocation.level as AdFilters['level'];
                }
            }
        } catch (error) {
            logger.warn('[AdAggregation] Failed to enrich canonical location coordinates', {
                locationId: effectiveFilters.locationId,
                error: error instanceof Error ? error.message : String(error)
            });
        }
    }
}
