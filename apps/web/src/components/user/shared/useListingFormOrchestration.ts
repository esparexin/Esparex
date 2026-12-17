import React from "react";
import { useListingSubmission } from "@/hooks/listings/useListingSubmission";
import { createServiceListing, updateServiceListing, createSparePartListing, updateSparePartListing } from "@/lib/api/user/listings/postingAPI";
import { LISTING_TYPE, EditPostSparePartFormSchema } from "@esparex/contracts";
import { toCanonicalGeoPoint, sanitizeMongoObjectId } from "@esparex/shared";
import { getBusinessLocationDisplay } from "./listingFormShared";
import { useListingFormLoad, ServiceListingEditSchema } from './useListingFormLoad';

export function useListingFormOrchestration(...args: Parameters<typeof useListingFormLoad>) {
    const listingFormLoadState = useListingFormLoad(...args);
    const {
        config, form, editId, onSubmitted, isEditMode, images, setImages, addImages, removeImage,
        isFetchingData, businessData,
    } = listingFormLoadState;

    const submitFn = React.useCallback(async (payload: Record<string, unknown>, options?: { idempotencyKey?: string }) => {
        const rawLoc = businessData?.location;
        const canonicalCoords = rawLoc?.coordinates ? toCanonicalGeoPoint(rawLoc.coordinates) : undefined;
        const location = rawLoc ? {
            city: rawLoc.city || "",
            state: rawLoc.state || "",
            country: rawLoc.country || "India",
            display: getBusinessLocationDisplay(rawLoc),
            address: rawLoc.address || rawLoc.formattedAddress || "",
            locationId: sanitizeMongoObjectId(rawLoc.locationId || rawLoc.id) || undefined,
            coordinates: canonicalCoords,
        } : undefined;

        if (!isEditMode && (!location || !location.coordinates)) {
            form.setError("location" as Parameters<typeof form.setError>[0], {
                type: "manual",
                message: "Valid business location with coordinates is required. Please update your location in Business Hub before publishing.",
            });
            throw new Error("Valid business location with coordinates is required.");
        }

        if (config.listingType === LISTING_TYPE.SERVICE) {
            if (isEditMode && editId) {
                return updateServiceListing(editId, {
                    title: payload.title,
                    description: payload.description,
                    images: payload.images,
                    serviceTypeIds: payload.serviceTypeIds,
                    priceMin: payload.price,
                    location,
                });
            }
            const { price, ...rest } = payload;
            return createServiceListing({
                ...rest,
                listingType: LISTING_TYPE.SERVICE,
                priceMin: price,
                location,
            }, { idempotencyKey: options?.idempotencyKey });
        } else {
            if (isEditMode && editId) {
                return updateSparePartListing(editId, {
                    title: payload.title,
                    description: payload.description,
                    price: payload.price,
                    images: payload.images ?? [],
                    location,
                });
            }
            return createSparePartListing({
                title: payload.title,
                listingType: LISTING_TYPE.SPARE_PART,
                categoryId: payload.categoryId,
                brandId: payload.brandId || undefined,
                sparePartId: payload.sparePartTypeId,
                price: payload.price,
                description: payload.description,
                images: payload.images ?? [],
                location,
            }, { idempotencyKey: options?.idempotencyKey });
        }
    }, [businessData?.location, config.listingType, editId, form, isEditMode]);

    const activePartialSchema = config.listingType === LISTING_TYPE.SERVICE
        ? ServiceListingEditSchema
        : EditPostSparePartFormSchema;

    const { onValidSubmit, isSubmitting } = useListingSubmission({
        form,
        listingImages: images,
        isEditMode,
        schema: config.schema,
        partialSchema: activePartialSchema,
        submitFn,
        onSuccess: onSubmitted,
    });

    return {
        images,
        setImages,
        addImages,
        removeImage,
        isFetchingData,
        businessData,
        onValidSubmit,
        isSubmitting,
    };
}
