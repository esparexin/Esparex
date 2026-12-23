import { useCallback, useMemo, useState } from "react";
import { resolveCatalogEntityId } from "@/lib/listings/postingFormNormalization";
import type { PostAdContextType } from "../context/types";
import { sanitizeMongoObjectId } from "@esparex/shared";
import { trackPostAdEvent } from "@/lib/analytics/trackPostAd";

export type PendingChange = { field: "category" | "brand"; apply: () => Promise<void> };

type CategoryDependencies = Pick<PostAdContextType,
    "form" | "categoryMap" | "brandMap" | "setFormError" | "loadBrandsForCategory" |
    "loadSparePartsForCategory" | "loadCategorySchema" | "loadModelsForBrand"
> & { setBrandIsPending: (isPending: boolean) => void };

export function useCategoryDependents({
    form, categoryMap, brandMap, setFormError, setBrandIsPending, loadBrandsForCategory,
    loadSparePartsForCategory, loadCategorySchema, loadModelsForBrand,
}: CategoryDependencies) {
    const [pendingChange, setPendingChange] = useState<PendingChange | null>(null);
    const selectedCategoryId = resolveCatalogEntityId(
        form.watch("categoryId"),
        form.watch("category")
    );
    
    const requiresScreenSize = useMemo(() => {
        const category = categoryMap[selectedCategoryId];
        if (!category) return false;
        return Boolean(category.hasScreenSizes);
    }, [selectedCategoryId, categoryMap]);

    /**
     * Centralized clearing of dependent fields child to Brand (models only).
     * Screen sizes, spare parts, and device condition are independent of brand and are not cleared.
     */
    const clearBrandDependents = useCallback(() => {
        form.setValue("model", "", { shouldDirty: true });
        form.setValue("modelId", "", { shouldDirty: true });
        form.setValue("customModelName", "", { shouldDirty: true });
    }, [form]);

    /**
     * Centralized clearing of all dependent fields child to Category (brand + model + screen size + spare parts + device condition).
     */
    const clearCategoryDependents = useCallback(() => {
        form.setValue("brand", "", { shouldDirty: true });
        form.setValue("brandId", "", { shouldDirty: true });
        form.setValue("customBrandName", "", { shouldDirty: true });
        clearBrandDependents();
        form.setValue("attributes", {}, { shouldDirty: true });
        form.clearErrors(["attributes", "brand", "model", "screenSize", "spareParts", "deviceCondition"]);
        form.setValue("screenSize", "", { shouldValidate: true, shouldDirty: true });
        form.setValue("spareParts", [], { shouldValidate: true, shouldDirty: true });
        form.setValue("deviceCondition", undefined, { shouldValidate: true, shouldDirty: true });
    }, [form, clearBrandDependents]);

    const selectCategory = useCallback(async (id: string) => {
        const values = form.getValues();
        if (id === resolveCatalogEntityId(values.categoryId, values.category)) return;
        const apply = async () => {
            setFormError(null);
            const options = { shouldValidate: true, shouldDirty: true, shouldTouch: true };
            form.setValue("category", id, options);
            form.setValue("categoryId", id, options);
            clearCategoryDependents();
            setBrandIsPending(false);
            trackPostAdEvent({ event: "category_selected", metadata: { categoryId: id, categoryName: categoryMap[id]?.name } });
            await Promise.all([loadBrandsForCategory(id), loadSparePartsForCategory(id), loadCategorySchema(id)]);
        };
        if (values.brand || values.brandId || values.model || values.modelId || values.deviceCondition ||
            values.screenSize || values.spareParts?.length || Object.keys(values.attributes ?? {}).length) {
            setPendingChange({ field: "category", apply });
            return;
        }
        await apply();
    }, [form, setFormError, clearCategoryDependents, setBrandIsPending, loadBrandsForCategory, loadSparePartsForCategory, loadCategorySchema, categoryMap]);

    const selectBrand = useCallback(async (id: string, name: string) => {
        const values = form.getValues();
        if (id ? id === values.brandId : !values.brandId && values.brand === name) return;
        const apply = async () => {
            setFormError(null);
            const options = { shouldValidate: true, shouldDirty: true, shouldTouch: true };
            form.setValue("brand", name, options);
            form.setValue("brandId", id, options);
            form.setValue("customBrandName", id ? "" : name, options);
            clearBrandDependents();
            setBrandIsPending(false);
            trackPostAdEvent({ event: "brand_selected", metadata: { brandId: id, brandName: name } });
            await loadModelsForBrand(id, selectedCategoryId);
        };
        if (values.model || values.modelId || values.customModelName) {
            setPendingChange({ field: "brand", apply });
            return;
        }
        await apply();
    }, [form, setFormError, clearBrandDependents, loadModelsForBrand, selectedCategoryId, setBrandIsPending]);

    const selectModel = useCallback((id: string, name: string) => {
        const values = form.getValues();
        if (id ? id === values.modelId : !values.modelId && values.model === name) return;
        setFormError(null);
        const options = { shouldValidate: true, shouldDirty: true, shouldTouch: true };
        form.setValue("model", name, options);
        form.setValue("modelId", id, options);
        form.setValue("customModelName", id ? "" : name, options);
        trackPostAdEvent({ event: "model_selected", metadata: { modelId: id, modelName: name } });
    }, [form, setFormError]);

    const handleBrandChange = useCallback(async (name: string, requestId?: string) => {
        const brandObj = brandMap[name];
        const brandId = requestId ?? (sanitizeMongoObjectId(brandObj?.id || brandObj?._id) || "");
        return selectBrand(brandId, name);
    }, [brandMap, selectBrand]);

    return {
        pendingChange, setPendingChange, requiresScreenSize,
        handleCategoryChange: selectCategory,
        handleBrandChange,
        handleModelChange: selectModel,
        selectCategory,
        selectBrand,
        selectModel,
        clearBrandDependents,
        clearCategoryDependents,
    };
}
