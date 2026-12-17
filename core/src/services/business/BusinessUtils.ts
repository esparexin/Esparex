import { normalizeLocation } from "../location/LocationNormalizer";
import { normalizeGeoPoint } from '@esparex/shared';
import { IBusinessDocument } from '../../models/Business';
import { type BusinessDocuments } from '../../domains/identity/application/business/BusinessDocuments';

export { type BusinessDocuments, toStringArray, toImageUrls, cleanupRemovedS3Objects, normalizeDocuments } from '../../domains/identity/application/business/BusinessDocuments';
export const DEFAULT_BUSINESS_TYPES = ['Repair services', 'Spare parts'] as const;

const ADDRESS_PINCODE_PATTERN = /\b\d{6}\b/;

export type BusinessLocationInput = {
    [key: string]: unknown;
    locationId?: unknown;
    city?: string;
    state?: string;
    country?: string;
    display?: string;
    coordinates?: unknown;
    address?: string;
    pincode?: string;
    shopNo?: string;
    street?: string;
    landmark?: string;
};

export type BusinessPayload = {
    [key: string]: unknown;
    mobile?: string;
    email?: string;
    gstNumber?: string;
    registrationNumber?: string;
    images?: unknown;
    documents?: BusinessDocuments;
    location?: BusinessLocationInput;
};

export type BusinessDocView = {
    _id?: unknown;
    userId?: unknown;
    name?: string;
    mobile?: string;
    businessTypes?: string[];
    images?: unknown;
    locationId?: unknown;
    documents?: IBusinessDocument[];
    location?: {
        address?: string;
        display?: string;
        shopNo?: string;
        street?: string;
        landmark?: string;
        city?: string;
        state?: string;
        country?: string;
        pincode?: string;
        coordinates?: unknown;
    };
};

export const asBusinessDocView = (value: unknown): BusinessDocView =>
    (value as BusinessDocView) || {};

export const asOptionalString = (value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined;
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
};

const extractPincodeFromAddress = (value: unknown): string | undefined => {
    const address = asOptionalString(value);
    if (!address) return undefined;
    return address.match(ADDRESS_PINCODE_PATTERN)?.[0];
};

export const joinLocationParts = (...parts: unknown[]): string | undefined => {
    const normalizedParts = parts
        .map((part) => asOptionalString(part))
        .filter((part): part is string => Boolean(part));

    return normalizedParts.length > 0 ? normalizedParts.join(', ') : undefined;
};

export type ResolvedBusinessLocation = Awaited<ReturnType<typeof normalizeLocation>>;

export const buildBusinessLocationPayload = ({
    currentLocation,
    incomingLocation,
    normalizedLocation,
    fallbackLocationId,
}: {
    currentLocation?: BusinessDocView['location'];
    incomingLocation: BusinessLocationInput;
    normalizedLocation: ResolvedBusinessLocation;
    fallbackLocationId?: unknown;
}) => {
    const incomingAddress = asOptionalString(incomingLocation.address);
    const resolvedShopNo = asOptionalString(incomingLocation.shopNo) ?? currentLocation?.shopNo;
    const resolvedStreet = asOptionalString(incomingLocation.street) ?? currentLocation?.street;
    const resolvedLandmark = asOptionalString(incomingLocation.landmark) ?? currentLocation?.landmark;
    const resolvedCity = asOptionalString(incomingLocation.city) || normalizedLocation?.city || currentLocation?.city;
    const resolvedState = asOptionalString(incomingLocation.state) || normalizedLocation?.state || currentLocation?.state;
    const resolvedCountry = asOptionalString(incomingLocation.country) || normalizedLocation?.country || currentLocation?.country;
    const resolvedPincode =
        asOptionalString(incomingLocation.pincode)
        || normalizedLocation?.pincode
        || extractPincodeFromAddress(incomingAddress)
        || currentLocation?.pincode;

    const computedAddress =
        joinLocationParts(resolvedShopNo, resolvedStreet, resolvedLandmark, resolvedCity, resolvedState, resolvedPincode)
        || joinLocationParts(resolvedCity, resolvedState, resolvedPincode);

    const resolvedAddress =
        incomingAddress
        || currentLocation?.address
        || computedAddress
        || 'Location TBD';

    const resolvedDisplay =
        asOptionalString(incomingLocation.display)
        || normalizedLocation?.display
        || currentLocation?.display
        || joinLocationParts(resolvedCity, resolvedState)
        || resolvedAddress;

    return {
        locationId: normalizedLocation?.locationId || fallbackLocationId,
        location: {
            ...currentLocation,
            address: resolvedAddress,
            display: resolvedDisplay,
            shopNo: resolvedShopNo,
            street: resolvedStreet,
            landmark: resolvedLandmark,
            city: resolvedCity,
            state: resolvedState,
            country: resolvedCountry,
            pincode: resolvedPincode,
            coordinates:
                normalizeGeoPoint(incomingLocation.coordinates)
                || normalizeGeoPoint(normalizedLocation?.coordinates)
                || currentLocation?.coordinates
        }
    };
};

export const getUniquenessConditions = (data: BusinessPayload) => {
    const conditions: Array<Record<string, string>> = [];
    const normalizedMobile = String(data.mobile || '').trim();
    const normalizedEmail = String(data.email || '').trim().toLowerCase();
    const normalizedGst = String(data.gstNumber || '').trim().toUpperCase();
    const normalizedRegistration = String(data.registrationNumber || '').trim().toUpperCase();

    if (normalizedMobile) conditions.push({ mobile: normalizedMobile });
    if (normalizedEmail) conditions.push({ email: normalizedEmail });
    if (normalizedGst) conditions.push({ gstNumber: normalizedGst });
    if (normalizedRegistration) conditions.push({ registrationNumber: normalizedRegistration });

    return {
        conditions,
        normalizedMobile,
        normalizedEmail,
        normalizedGst,
        normalizedRegistration
    };
};
