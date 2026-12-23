"use client";

import { useCallback } from "react";
import { usePostAdCatalog, usePostAdFlow, usePostAdAction } from "../../context";
import { FormItem, FieldRoot, FieldLabel, FieldControl, FieldMessage } from "@esparex/ui";
import { BrandSearchSelect } from "@/components/user/BrandSearchSelect";

export function BrandSection() {
    const { availableBrands, brandMap, isLoadingBrands, brandsError } = usePostAdCatalog();
    const { watch, handleBrandChange, refreshBrands } = usePostAdAction();
    const { isEditMode } = usePostAdFlow();

    const categoryId = String(watch("categoryId") || watch("category") || "");
    const brandNameValue = String(watch("brand") ?? "");
    const customBrandName = String(watch("customBrandName") ?? "");

    const onBrandChange = useCallback((name: string, id?: string) => {
        if (!isEditMode) void handleBrandChange(name, id);
    }, [isEditMode, handleBrandChange]);

    return (
        <section className="flex flex-col gap-2" aria-labelledby="brand-heading">
            <h2 id="brand-heading" className="sr-only">Brand</h2>
            <FieldRoot
                name="brand"
                render={() => (
                    <FormItem className="flex flex-col gap-1.5">
                        <FieldLabel required className="text-caption sm:text-small font-medium text-foreground-secondary">Brand</FieldLabel>
                        <FieldControl animateOnError>
                            <BrandSearchSelect 
                                brands={availableBrands} 
                                brandMap={brandMap} 
                                categoryId={categoryId} 
                                value={brandNameValue} 
                                onChange={(_id, name) => onBrandChange(name, _id)}
                                onProposeCustom={name => onBrandChange(name, "")}
                                onClear={() => onBrandChange("", "")}
                                isCustom={Boolean(customBrandName)}
                                disabled={isEditMode} 
                                loading={isLoadingBrands}
                                loadError={brandsError}
                                onRetry={refreshBrands}
                                placeholder={isLoadingBrands ? "Loading brands…" : "Search or select brand"} 
                            />
                        </FieldControl>
                        <FieldMessage />
                    </FormItem>
                )}
            />
        </section>
    );
}
