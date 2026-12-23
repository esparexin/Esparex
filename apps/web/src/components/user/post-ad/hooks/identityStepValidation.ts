import { Path, UseFormReturn } from "react-hook-form";
import { AdPayload as PostAdFormData } from "@/schemas/adPayload.schema";
import type { CategoryFilter } from "@esparex/contracts";
import type { SparePart } from "@/lib/api/user/masterData";

import { getVisibleAttributeFilters } from "../steps/common/attribute-fields";

export function validateIdentityStep({
    form, requiresScreenSize, categoryFilters, availableSpareParts,
}: {
    form: UseFormReturn<PostAdFormData>;
    requiresScreenSize: boolean;
    categoryFilters: CategoryFilter[];
    availableSpareParts: SparePart[];
}) {
    let hasErrors = false;
    const { categoryId: catId, brand: brandName, screenSize: sz, deviceCondition: dc } = form.getValues();

    if (!catId) {
        form.setError("categoryId" as Path<PostAdFormData>, {
            type: "manual",
            message: "Please select a category",
        });
        hasErrors = true;
    }

    if (!brandName) {
        form.setError("brand" as Path<PostAdFormData>, {
            type: "manual",
            message: "Please select a brand",
        });
        hasErrors = true;
    }

    const spareParts = (form.getValues("spareParts") || []) as string[];
    if (availableSpareParts.length > 0 && spareParts.length === 0) {
        form.setError("spareParts" as Path<PostAdFormData>, {
            type: "manual",
            message: "Please select at least one working spare part",
        });
        hasErrors = true;
    }

    if (requiresScreenSize && !sz) {
        form.setError("screenSize" as Path<PostAdFormData>, {
            type: "manual",
            message: "Please select a screen size",
        });
        hasErrors = true;
    }

    const attributes = form.getValues("attributes") as Record<string, unknown> | undefined;
    form.clearErrors("attributes");
    getVisibleAttributeFilters({ filters: categoryFilters }, attributes).forEach((filter) => {
        if (!filter.isRequired) return;
        const value = attributes?.[filter.id];
        const isMissing = Array.isArray(value)
            ? value.length === 0
            : value === undefined || value === null || String(value).trim().length === 0;
        if (!isMissing) return;

        form.setError(`attributes.${filter.id}` as Path<PostAdFormData>, {
            type: "manual",
            message: `${filter.name} is required`,
        });
        hasErrors = true;
    });

    if (!dc) {
        form.setError("deviceCondition" as Path<PostAdFormData>, {
            type: "manual",
            message: "Please select device condition",
        });
        hasErrors = true;
    }
    return hasErrors;
}
