import React from "react";
import type { UseFormReturn, FieldValues } from "react-hook-form";
import { useGenericListingForm } from "@/components/user/shared/useGenericListingForm";
import { buildServiceListingEditValues, buildSparePartListingEditValues, resolveServiceTypeSelectionIds } from "@/lib/listings/postingFormNormalization";
import type { ListingFormConfig } from "./listingFormConfig";
import { LISTING_TYPE, ServiceListingPayloadSchema } from "@esparex/contracts";
import type { ServiceType } from "@/lib/api/user/masterData";

export const ServiceListingEditSchema = ServiceListingPayloadSchema.partial({
    categoryId: true,
    brandId: true,
    modelId: true,
    serviceTypeIds: true,
});

interface UseListingFormOrchestrationProps {
    config: ListingFormConfig;
    form: UseFormReturn<FieldValues>;
    editId?: string;
    loadBrandsForCategory: (categoryId: string) => Promise<void>;
    loadCatalogItems: (categoryId: string) => Promise<unknown>;
    onSubmitted: () => void;
}

export function useListingFormLoad({
    config,
    form,
    editId,
    loadBrandsForCategory,
    loadCatalogItems,
    onSubmitted,
}: UseListingFormOrchestrationProps) {

    const isEditMode = Boolean(editId);
    const { setValue } = form;

    const onDataLoaded = React.useCallback(async (payload: Record<string, unknown>) => {
        if (config.listingType === LISTING_TYPE.SERVICE) {
            const normalizedValues = buildServiceListingEditValues(payload);
            form.reset(normalizedValues);

            if (normalizedValues.categoryId) {
                const [, serviceTypes] = await Promise.all([
                    loadBrandsForCategory(normalizedValues.categoryId),
                    loadCatalogItems(normalizedValues.categoryId) as Promise<ServiceType[]>,
                ]);
                const resolvedIds = resolveServiceTypeSelectionIds(
                    normalizedValues.serviceTypeIds ?? [],
                    serviceTypes
                );
                if (resolvedIds.length > 0) {
                    setValue("serviceTypeIds", resolvedIds, { shouldValidate: true });
                }
            }
        } else {
            const normalizedValues = buildSparePartListingEditValues(payload);
            form.reset(normalizedValues);
            const categoryId = normalizedValues.categoryId || "";
            if (categoryId) {
                await Promise.all([
                    loadBrandsForCategory(categoryId),
                    loadCatalogItems(categoryId),
                ]);
            }
        }
    }, [config.listingType, form, loadBrandsForCategory, loadCatalogItems, setValue]);

    const { images, setImages, addImages, removeImage, isFetchingData, retryLoad, businessData } = useGenericListingForm({
        maxImages: config.maxImages,
        form,
        editId,
        onDataLoaded,
    });

    return {
        config, form, editId, onSubmitted, isEditMode, images, setImages, addImages, removeImage,
        isFetchingData, retryLoad, businessData,
    };
}
