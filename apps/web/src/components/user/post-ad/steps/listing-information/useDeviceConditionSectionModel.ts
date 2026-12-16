"use client";
import { useCallback, useEffect } from "react";
import { usePostAdCatalog, usePostAdAction, usePostAdFlow } from "../../context";
import { clearStep2GeneratedDetails } from "../../hooks/useCategoryDependents";

export function useDeviceConditionSectionModel() {

    const { availableSpareParts, isLoadingSpareParts, sparePartsError, sparePartActiveCategoryId } = usePostAdCatalog();
    const { watch, loadSparePartsForCategory } = usePostAdAction();
    const { form, errors } = usePostAdFlow();

    const categoryId = String(watch("categoryId") || watch("category") || "");
    const spareParts = (watch("spareParts") || []) as string[];
    const sparePartsErrorMsg = errors.spareParts?.message as string | undefined;

    const handleSparePartsChange = useCallback((selectedIds: string | string[]) => {
        const ids = Array.isArray(selectedIds) ? selectedIds : [selectedIds];
        form.setValue("spareParts", ids, {
            shouldValidate: true,
            shouldDirty: true,
            shouldTouch: true,
        });
        if (ids.length > 0) {
            form.clearErrors("spareParts");
        }
        clearStep2GeneratedDetails(form);
    }, [form]);

    // Ensure spare parts catalog is loaded for the active category (e.g. on restored draft)
    useEffect(() => {
        if (categoryId && sparePartActiveCategoryId !== categoryId) {
            void loadSparePartsForCategory(categoryId);
        }
    }, [categoryId, sparePartActiveCategoryId, loadSparePartsForCategory]);

    const isSparePartsPending = Boolean(categoryId) && (isLoadingSpareParts || sparePartActiveCategoryId !== categoryId);
    const hasSpareParts = availableSpareParts.length > 0;
    const shouldRenderSparePartsSection = Boolean(categoryId) && (isSparePartsPending || Boolean(sparePartsError) || hasSpareParts);

    return {
        availableSpareParts, sparePartsError, loadSparePartsForCategory, form, categoryId, spareParts,
        sparePartsErrorMsg, handleSparePartsChange, isSparePartsPending, hasSpareParts,
        shouldRenderSparePartsSection,
    };
}
