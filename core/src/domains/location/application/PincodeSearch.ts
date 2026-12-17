import { Location, logger, escapeRegExp, AppError, normalizeLocationNameForSearch, withPublicCanonicalLocationFilter, mapLocationDocsToResponses, mapToLocationResponse } from '../../../services/location/_shared/locationServiceBase';
import type { NormalizedLocationResponse } from '../../../services/location/_shared/locationServiceBase';
import { fetchNominatimJson } from '../../../services/location/NominatimGeocode';

const lookupPincodeViaNominatim = async (pincode: string): Promise<NormalizedLocationResponse | null> => {
    const url = `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(pincode)}&country=India&format=json&limit=1&addressdetails=1`;

    // Nominatim HTTP owned by NominatimGeocode SSOT (audit E19).
    // Endpoint-specific pincode parsing stays here (forward search,
    // not reverse geocode). Timeout now honors the 4s ceiling.
    const results = await fetchNominatimJson<Array<{
        address?: { city?: string; town?: string; village?: string; county?: string; state?: string; postcode?: string };
        lat?: string; lon?: string; display_name?: string;
    }>>(url, 'pincode-search');

    const first = results?.[0];
    if (!first?.address) {
        logger.info('Nominatim: No address found for pincode', { pincode });
        return null;
    }
    const addr = first.address;
    const city = addr.city || addr.town || addr.village || addr.county || '';
    const state = addr.state || '';
    if (!city || !state) {
        logger.info('Nominatim: Incomplete data (city/state missing)', { pincode, addr });
        return null;
    }
    const lat = parseFloat(first.lat ?? '');
    const lon = parseFloat(first.lon ?? '');

    logger.info('Nominatim: Successfully resolved pincode', { pincode, city, state });
    return mapToLocationResponse({
        name: city,
        city,
        state,
        country: 'India',
        level: 'city',
        display: `${city}, ${state}`,
        address: `${city}, ${state} - ${pincode}`,
        pincode,
        isActive: true,
        coordinates: !isNaN(lat) && !isNaN(lon) ? { type: 'Point', coordinates: [lon, lat] } : undefined,
    });
};

export const lookupLocationByPincode = async (
    pincode: string
): Promise<NormalizedLocationResponse | null> => {
    if (!/^\d{6}$/.test(pincode)) {
        throw new AppError('Valid 6-digit pincode is required', 400, 'INVALID_PINCODE');
    }

    const exactAliasRegex = new RegExp(`(^|\\b)${escapeRegExp(pincode)}(\\b|$)`, 'i');
    const exactCandidates = await Location.find(withPublicCanonicalLocationFilter({
        $or: [
            { aliases: exactAliasRegex },
            { name: exactAliasRegex },
            { normalizedName: normalizeLocationNameForSearch(pincode) }
        ]
    }))
        .select('name country level coordinates isPopular isActive verificationStatus parentId path aliases')
        .sort({ isPopular: -1, priority: -1, name: 1 })
        .limit(5)
        .lean();

    if (exactCandidates.length > 0) {
        const [bestMatch] = await mapLocationDocsToResponses(exactCandidates);
        if (bestMatch) return {
            ...bestMatch,
            pincode,
        };
    }

    return lookupPincodeViaNominatim(pincode);
};
