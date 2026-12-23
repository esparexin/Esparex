"use client";

import { ListingForm } from "@/components/user/shared/ListingForm";
import { Wrench } from "@esparex/ui";
import { SERVICE_LIMITS, LISTING_TYPE, TEXT_LIMITS, ServiceListingPayloadSchema } from "@esparex/contracts";
import type { ListingFormConfig } from "@/components/user/shared/listingFormConfig";

const serviceFormConfig: ListingFormConfig = {
    listingType: LISTING_TYPE.SERVICE,
    schema: ServiceListingPayloadSchema,
    formSchema: ServiceListingPayloadSchema.omit({ images: true }),
    maxImages: SERVICE_LIMITS.IMAGES.MAX,
    entityLabel: "Service",
    pendingSection: "services",
    formId: "post-service-form",
    icon: Wrench,
    catalogFieldName: "serviceTypeIds",
    catalogLabel: "Service Types",
    catalogMultiSelect: true,
    catalogEmptyErrorMessage: "No service types are configured for this category yet. Choose another category to continue.",
    titleProps: {
        label: "Service Title",
        placeholder: "e.g. iPhone Screen Replacement",
        maxLength: TEXT_LIMITS.TITLE_EXTENDED.MAX,
    },
    descriptionProps: {
        label: "Description & Supported Devices",
        placeholder: "Describe supported device models, turnaround time, warranty terms, and service scope...",
        helperText: "List supported device models and what is included in your repair or servicing.",
        maxLength: TEXT_LIMITS.DESCRIPTION_EXTENDED.MAX,
    },
    defaultValues: {
        title: "",
        categoryId: "",
        brandId: "",
        serviceTypeIds: [],
        price: undefined,
        description: "",
    },
};

export function PostServiceForm({ editServiceId }: { editServiceId?: string }) {
    return <ListingForm key={editServiceId} config={serviceFormConfig} editId={editServiceId} />;
}
