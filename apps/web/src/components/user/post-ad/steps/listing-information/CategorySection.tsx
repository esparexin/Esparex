"use client";

import { useCallback } from "react";
import { usePostAdCatalog, usePostAdFlow, usePostAdAction } from "../../context";
import { FormItem, FieldRoot, FieldLabel, FieldControl, FieldMessage } from "@esparex/ui";
import type { FieldValues } from "react-hook-form";
import { CategorySelectorGrid } from "@/components/user/shared/ListingFormFields";
import { Tag } from "@esparex/ui";

export function CategorySection() {
    const { dynamicCategories } = usePostAdCatalog();
    const { isEditMode } = usePostAdFlow();
    const { watch, handleCategoryChange } = usePostAdAction();

    const categoryId = String(watch("categoryId") || watch("category") || "");

    const onCategoryClick = useCallback((catId: string) => {
        if (isEditMode) return;
        handleCategoryChange(catId);
    }, [isEditMode, handleCategoryChange]);



    return (
        <section className="flex flex-col gap-2" aria-labelledby="category-heading">
            <h2 id="category-heading" className="sr-only">Category</h2>
            <FieldRoot<FieldValues>
                name="categoryId"
                render={() => (
                    <FormItem className="flex flex-col gap-1.5">
                        <FieldLabel required className="text-caption sm:text-small font-medium text-foreground-secondary">Category</FieldLabel>
                        <FieldControl animateOnError>
                            <CategorySelectorGrid
                                categories={dynamicCategories}
                                selectedCategoryId={categoryId}
                                onSelect={onCategoryClick}
                                disabled={isEditMode}
                                defaultIcon={Tag}
                            />
                        </FieldControl>
                        <FieldMessage />
                    </FormItem>
                )}
            />
        </section>
    );
}
