import { LISTING_TYPE, type ListingTypeValue } from '@esparex/contracts';
import { type ListingTypeIntegrityInput, type CategoryCapabilityInput, type ListingTypeInferenceResult, getListingTypeCapability, collectServiceSignals, collectSparePartSignals, type ListingTypeRemediationDecision } from './listingTypeSignals';

export { type ListingTypeCapability, type ListingTypeIntegrityInput, type ListingTypeInferenceConfidence, type ListingTypeInferenceResult, type ListingTypeRemediationDecision, getListingTypeCapability } from './listingTypeSignals';
export const inferListingType = (
    input: ListingTypeIntegrityInput,
    categoryCapabilityInput?: CategoryCapabilityInput
): ListingTypeInferenceResult => {
    const capability = getListingTypeCapability(categoryCapabilityInput);
    const serviceSignals = collectServiceSignals(input);
    const sparePartSignals = collectSparePartSignals(input);
    const hasServiceSignals = serviceSignals.length > 0;
    const hasSparePartSignals = sparePartSignals.length > 0;

    if (hasServiceSignals && hasSparePartSignals) {
        return {
            listingType: LISTING_TYPE.AD,
            confidence: 'conflict',
            reason: `conflicting_signals:${[...serviceSignals, ...sparePartSignals].join(',')}`,
            serviceSignals,
            sparePartSignals,
            capability,
        };
    }

    if (hasSparePartSignals) {
        return {
            listingType: LISTING_TYPE.SPARE_PART,
            confidence: 'high',
            reason: `spare_part_signals:${sparePartSignals.join(',')}`,
            serviceSignals,
            sparePartSignals,
            capability,
        };
    }

    if (hasServiceSignals) {
        return {
            listingType: LISTING_TYPE.SERVICE,
            confidence: 'high',
            reason: `service_signals:${serviceSignals.join(',')}`,
            serviceSignals,
            sparePartSignals,
            capability,
        };
    }

    if (capability.supportsAd && !capability.supportsService && !capability.supportsSparePart) {
        return {
            listingType: LISTING_TYPE.AD,
            confidence: 'high',
            reason: 'category_supports_only_ad',
            serviceSignals,
            sparePartSignals,
            capability,
        };
    }

    if (capability.supportsService && !capability.supportsAd && !capability.supportsSparePart) {
        return {
            listingType: LISTING_TYPE.SERVICE,
            confidence: 'low',
            reason: 'category_supports_only_service_without_service_signals',
            serviceSignals,
            sparePartSignals,
            capability,
        };
    }

    if (capability.supportsSparePart && !capability.supportsAd && !capability.supportsService) {
        return {
            listingType: LISTING_TYPE.SPARE_PART,
            confidence: 'low',
            reason: 'category_supports_only_spare_part_without_spare_signals',
            serviceSignals,
            sparePartSignals,
            capability,
        };
    }

    return {
        listingType: LISTING_TYPE.AD,
        confidence: capability.supportsAd ? 'medium' : 'high',
        reason: capability.supportsAd
            ? 'generic_listing_without_service_or_spare_signals'
            : 'default_fallback_ad',
        serviceSignals,
        sparePartSignals,
        capability,
    };
};

export const getListingTypeRemediation = (
    currentType: ListingTypeValue,
    input: ListingTypeIntegrityInput,
    categoryCapabilityInput?: CategoryCapabilityInput
): ListingTypeRemediationDecision | null => {
    const inferred = inferListingType(input, categoryCapabilityInput);

    if (inferred.confidence === 'conflict' || inferred.confidence === 'low') {
        return null;
    }

    if (inferred.listingType === currentType) {
        return null;
    }

    return {
        from: currentType,
        to: inferred.listingType,
        confidence: inferred.confidence,
        reason: inferred.reason,
    };
};
