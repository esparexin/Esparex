import { LISTING_TYPE, type ListingTypeValue } from '@esparex/contracts';

export type CategoryCapabilityInput = string[] | null | undefined;

export type ListingTypeCapability = {
    supportsAd: boolean;
    supportsService: boolean;
    supportsSparePart: boolean;
};

export type ListingTypeIntegrityInput = {
    sparePartId?: unknown;
    sparePartIds?: unknown;
    stock?: unknown;
    serviceTypeIds?: unknown;
    priceMin?: unknown;
    priceMax?: unknown;
    diagnosticFee?: unknown;
    onsiteService?: unknown;
    turnaroundTime?: unknown;
    included?: unknown;
    excluded?: unknown;
};

export type ListingTypeInferenceConfidence = 'high' | 'medium' | 'low' | 'conflict';

export type ListingTypeInferenceResult = {
    listingType: ListingTypeValue;
    confidence: ListingTypeInferenceConfidence;
    reason: string;
    serviceSignals: string[];
    sparePartSignals: string[];
    capability: ListingTypeCapability;
};

export type ListingTypeRemediationDecision = {
    from: ListingTypeValue;
    to: ListingTypeValue;
    confidence: Exclude<ListingTypeInferenceConfidence, 'conflict' | 'low'>;
    reason: string;
};

const hasFiniteNumber = (value: unknown): boolean =>
    typeof value === 'number' && Number.isFinite(value);

const hasNonEmptyString = (value: unknown): boolean =>
    typeof value === 'string' && value.trim().length > 0;

const hasNonEmptyArray = (value: unknown): boolean =>
    Array.isArray(value) && value.length > 0;

export const getListingTypeCapability = (listingType: CategoryCapabilityInput): ListingTypeCapability => {
    const values = Array.isArray(listingType)
        ? listingType.filter((value): value is string => typeof value === 'string')
        : [];

    return {
        supportsAd: values.includes(LISTING_TYPE.AD),
        supportsService: values.includes(LISTING_TYPE.SERVICE),
        supportsSparePart: values.includes(LISTING_TYPE.SPARE_PART),
    };
};

export const collectServiceSignals = (input: ListingTypeIntegrityInput): string[] => {
    const signals: string[] = [];

    if (hasNonEmptyArray(input.serviceTypeIds)) signals.push('serviceTypeIds');
    if (hasFiniteNumber(input.priceMin)) signals.push('priceMin');
    if (hasFiniteNumber(input.priceMax)) signals.push('priceMax');
    if (hasFiniteNumber(input.diagnosticFee)) signals.push('diagnosticFee');
    if (typeof input.onsiteService === 'boolean') signals.push('onsiteService');
    if (hasNonEmptyString(input.turnaroundTime)) signals.push('turnaroundTime');
    if (hasNonEmptyString(input.included)) signals.push('included');
    if (hasNonEmptyString(input.excluded)) signals.push('excluded');

    return signals;
};

export const collectSparePartSignals = (input: ListingTypeIntegrityInput): string[] => {
    const signals: string[] = [];

    if (input.sparePartId) signals.push('sparePartId');
    if (hasNonEmptyArray(input.sparePartIds)) signals.push('sparePartIds');
    if (hasFiniteNumber(input.stock)) signals.push('stock');

    return signals;
};
