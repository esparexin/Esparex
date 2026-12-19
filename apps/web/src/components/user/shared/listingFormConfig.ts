import type { FieldValues } from "react-hook-form";
import type { ZodType } from "zod";
import type { LISTING_TYPE } from "@esparex/contracts";
import type { AccountListingSection } from "@/lib/accountListingRoutes";
import type { LucideIcon } from "@esparex/ui";

export interface ListingFormConfig {
    /** Target listing type: SERVICE or SPARE_PART */
    listingType: typeof LISTING_TYPE.SERVICE | typeof LISTING_TYPE.SPARE_PART;

    /** Zod validation schema */
    schema: ZodType<FieldValues, FieldValues>;
    /** Fields validated before local files have been uploaded. */
    formSchema?: ZodType<FieldValues, FieldValues>;
    maxImages: number;

    /** Display name of entity (e.g. "Service", "Spare Part") */
    entityLabel: string;

    /** Section key for pending listings route ("services" | "spare-parts") */
    pendingSection: AccountListingSection;

    /** Form HTML ID */
    formId: string;

    /** Primary icon component */
    icon: LucideIcon;

    /** RHF field name for catalog selection ("serviceTypeIds" or "sparePartTypeId") */
    catalogFieldName: "serviceTypeIds" | "sparePartTypeId";

    /** Catalog section label */
    catalogLabel: string;

    /** Selection mode: multi-select (Service) vs single-select (Spare Part) */
    catalogMultiSelect: boolean;


    /** Empty category error message when no catalog items exist */
    catalogEmptyErrorMessage: string;

    /** Title field configuration */
    titleProps: {
        label: string;
        placeholder: string;
        maxLength: number;
    };

    /** Description field configuration */
    descriptionProps: {
        label?: string;
        placeholder: string;
        helperText?: string;
        maxLength: number;
    };

    /** Initial default values for form initialization */
    defaultValues: Record<string, unknown>;
}
