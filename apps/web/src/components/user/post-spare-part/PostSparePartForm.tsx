"use client";

import { ListingForm } from "@/components/user/shared/ListingForm";
import { CircuitBoard } from "@esparex/ui";
import { SPARE_PART_LIMITS, LISTING_TYPE, TEXT_LIMITS, PostSparePartFormSchema } from "@esparex/contracts";
import type { ListingFormConfig } from "@/components/user/shared/listingFormConfig";

const sparePartFormConfig: ListingFormConfig = {
    listingType: LISTING_TYPE.SPARE_PART,
    schema: PostSparePartFormSchema,
    maxImages: SPARE_PART_LIMITS.IMAGES.MAX,
    entityLabel: "Spare Part",
    pendingSection: "spare-parts",
    formId: "post-spare-part-form",
    icon: CircuitBoard,
    catalogFieldName: "sparePartTypeId",
    catalogLabel: "Spare Part Type",
    catalogMultiSelect: false,
    catalogEmptyErrorMessage: "No spare part types are configured for this category yet. Choose another category to continue.",
    titleProps: {
        label: "Part Title",
        placeholder: "e.g. iPhone 14 OEM Display Screen",
        maxLength: SPARE_PART_LIMITS.TITLE.MAX,
    },
    descriptionProps: {
        label: "Description & Supported Models",
        placeholder: "List compatible device models (e.g. MacBook Pro A2338, iPhone 14 Pro), part condition, warranty, or specifications...",
        helperText: "Specify all compatible models, part numbers, and condition to help buyers find your part.",
        maxLength: TEXT_LIMITS.DESCRIPTION_EXTENDED.MAX,
    },
    defaultValues: {
        title: "",
        categoryId: "",
        brandId: "",
        sparePartTypeId: "",
        price: undefined,
        description: "",
    },
};

export default function PostSparePartForm({ editSparePartId }: { editSparePartId?: string }) {
    return <ListingForm key={editSparePartId} config={sparePartFormConfig} editId={editSparePartId} />;
}
