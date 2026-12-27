"use client";
import { resolveListingSpareParts, resolveListingSparePartsCount } from "@/lib/listings/listingPresentation";
import { type ListingDescriptionTabProps } from './listingDescriptionTabTypes';

export function prepareDescription({
    ad,
    description,
    id = "tabpanel-description",
    ariaLabelledBy = "tab-description",
}: ListingDescriptionTabProps) {

    const isService = ad.listingType === 'service';
    const isSparePart = ad.listingType === 'spare_part';
    const resolvedSpareParts = resolveListingSpareParts(ad);
    const sparePartsCount = resolveListingSparePartsCount(ad);

    return {
        ad, description, id, ariaLabelledBy, isService, isSparePart,
        resolvedSpareParts, sparePartsCount,
    };
}
