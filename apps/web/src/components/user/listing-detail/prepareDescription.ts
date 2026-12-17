"use client";
import { resolveListingSpareParts, resolveListingSparePartsCount } from "@/lib/listings/listingPresentation";
import type { UserListing } from "@/lib/api/user/listings";
import { type ListingDescriptionTabProps } from './listingDescriptionTabTypes';

export function prepareDescription({
    ad,
    description,
    id = "tabpanel-description",
    ariaLabelledBy = "tab-description",
}: ListingDescriptionTabProps) {

    const isService = ad.listingType === 'service';
    const isSparePart = ad.listingType === 'spare_part';
    const serviceListing = ad as UserListing;
    const hasAttributes = isService || isSparePart || !!ad.warranty || Boolean(serviceListing.turnaroundTime);
    const resolvedSpareParts = resolveListingSpareParts(ad);
    const sparePartsCount = resolveListingSparePartsCount(ad);
    // Resolved service types from backend aggregation (serviceTypeIds → name)
    const serviceTypes = serviceListing.serviceTypes?.filter((st) => !!st?.name) ?? [];

    return {
        ad, description, id, ariaLabelledBy, isService, isSparePart, serviceListing, hasAttributes,
        resolvedSpareParts, sparePartsCount, serviceTypes,
    };
}
