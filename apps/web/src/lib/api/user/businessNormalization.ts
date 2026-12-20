import { asOptionalString } from '@esparex/shared';
import { normalizeBusinessStatus } from '@/lib/status/statusNormalization';
import { Business as SharedBusiness } from "@esparex/contracts";
import { Service as SharedService } from "@esparex/contracts";
import { normalizeToAppLocation as normalizeLocation } from '@/lib/location/locationService';
import { toSafeImageArray } from '@/lib/image/imageUrl';

// Re-export shared types for local use, adding any frontend-specific extensions if needed
export type ApiBusiness = SharedBusiness;

export type Business = SharedBusiness;

export type Service = SharedService;

export const UNKNOWN_BUSINESS_LOCATION = "Unknown Location";

// P7: asOptionalString imported from @esparex/shared (single owner).
const joinLocationParts = (...parts: unknown[]): string | undefined => {
    const normalizedParts = parts
        .map((part) => asOptionalString(part))
        .filter((part): part is string => Boolean(part));

    return normalizedParts.length > 0 ? normalizedParts.join(", ") : undefined;
};

export function normalizeBusiness(
    apiBusiness: ApiBusiness | null | undefined | Record<string, unknown>
): Business | null {
    if (!apiBusiness) return null;

    // Use shared normalization (handles coordinates & display logic)
    // We pass apiBusiness.location which has the raw structure
    const rawLocationVal: unknown = apiBusiness.location;
    const rawLocation =
        apiBusiness.location && typeof apiBusiness.location === "object"
            ? (rawLocationVal as Record<string, unknown>)
            : {};
    const normalizedLoc = normalizeLocation(rawLocation);

    const normalizedStatus = normalizeBusinessStatus(apiBusiness.status);
    const resolvedDisplay =
        asOptionalString(rawLocation.display)
        || normalizedLoc?.display
        || normalizedLoc?.formattedAddress
        || joinLocationParts(rawLocation.city, rawLocation.state)
        || UNKNOWN_BUSINESS_LOCATION;
    const resolvedAddress =
        asOptionalString(rawLocation.address)
        || normalizedLoc?.formattedAddress
        || resolvedDisplay;
    const normalizedBusinessLocation = {
        ...rawLocation,
        ...(normalizedLoc ?? {}),
        locationId:
            asOptionalString(rawLocation.locationId)
            || apiBusiness.locationId
            || normalizedLoc?.locationId,
        address: resolvedAddress,
        formattedAddress: normalizedLoc?.formattedAddress || resolvedAddress,
        display: resolvedDisplay,
        shopNo: asOptionalString(rawLocation.shopNo),
        street: asOptionalString(rawLocation.street),
        landmark: asOptionalString(rawLocation.landmark),
        city: normalizedLoc?.city || asOptionalString(rawLocation.city) || "",
        state: normalizedLoc?.state || asOptionalString(rawLocation.state) || "",
        country: normalizedLoc?.country || asOptionalString(rawLocation.country) || "India",
        pincode: normalizedLoc?.pincode || asOptionalString(rawLocation.pincode),
        coordinates: normalizedLoc?.coordinates || rawLocation.coordinates,
    };

    return {
        ...apiBusiness,
        sellerId: apiBusiness.sellerId || "",
        mobile: apiBusiness.mobile || "",
        isVerified: normalizedStatus === 'live',
        status: normalizedStatus as ApiBusiness['status'],
        logo: apiBusiness.logo,
        coverImage: apiBusiness.coverImage,
        images: toSafeImageArray(apiBusiness.images),
        documents: Object.assign(
            Array.isArray(apiBusiness.documents) ? [...apiBusiness.documents] : [],
            {
                idProof: Array.isArray(apiBusiness.documents)
                    ? apiBusiness.documents.filter(d => d.type === 'id_proof').map(d => d.url)
                    : (apiBusiness.documents as Record<string, unknown> | undefined)?.idProof as string[] || [],
                idProofType: Array.isArray(apiBusiness.documents)
                    ? apiBusiness.documents.find(d => d.type === 'id_proof')?.idProofType
                    : (apiBusiness.documents as Record<string, unknown> | undefined)?.idProofType as string,
                businessProof: Array.isArray(apiBusiness.documents)
                    ? apiBusiness.documents.filter(d => d.type === 'business_proof').map(d => d.url)
                    : (apiBusiness.documents as Record<string, unknown> | undefined)?.businessProof as string[] || [],
                certificates: Array.isArray(apiBusiness.documents)
                    ? apiBusiness.documents.filter(d => d.type === 'certificate').map(d => d.url)
                    : (apiBusiness.documents as Record<string, unknown> | undefined)?.certificates as string[] || []
            }
        ),
        location: normalizedBusinessLocation
    } as Business;
}
