"use client";

import { useCallback, useId } from "react";
import { usePostAdCatalog, usePostAdFlow, usePostAdAction } from "../../context";
import { Field } from "@esparex/ui";
import { useStepFieldError } from "../common/Utils";
import { cn } from "@/lib/utils";
import { getVisibleAttributeFilters, renderAttributeField } from "../common/attribute-fields";

import { clearStep2GeneratedDetails } from "../../hooks/useCategoryDependents";

export function SpecificationSection() {
    const { categorySchema, requiresScreenSize, availableSizes } = usePostAdCatalog();
    const { isEditMode, form } = usePostAdFlow();
    const { watch, setValue } = usePostAdAction();

    const attributes = watch("attributes") as Record<string, unknown> | undefined;
    const screenSize = String(watch("screenSize") || "");

    const getFieldError = useStepFieldError(1);
    const sizeId = useId();
    const screenSizeError = getFieldError("screenSize");

    const onScreenSizeChange = useCallback((val: string) => {
        const current = form.getValues("screenSize");
        if (current !== val) {
            setValue("screenSize", val, { shouldValidate: true, shouldDirty: true, shouldTouch: true });
            clearStep2GeneratedDetails(form);
        }
    }, [form, setValue]);

    const updateAttribute = useCallback((id: string, value: unknown) => {
        const current = form.getValues("attributes") as Record<string, unknown> | undefined;
        setValue("attributes", { ...(current ?? {}), [id]: value } as Record<string, unknown>, { shouldValidate: true, shouldDirty: true, shouldTouch: true });
        clearStep2GeneratedDetails(form);
    }, [form, setValue]);

    const dynamicAttributeFilters = getVisibleAttributeFilters(categorySchema, attributes);
    
    if (dynamicAttributeFilters.length === 0 && !requiresScreenSize) {
        return null;
    }

    return (
        <div className="flex flex-col gap-2.5">
            {dynamicAttributeFilters.length > 0 ? (
                <fieldset disabled={isEditMode} className={cn("space-y-2.5 rounded-2xl border border-border bg-muted/20 p-2.5 m-0", isEditMode && "opacity-60 cursor-not-allowed")}>
                    <div>
                        <p className="text-tiny sm:text-caption font-bold uppercase tracking-wider text-foreground-tertiary">Category Details</p>
                    </div>
                    <div className="space-y-2.5">
                        {dynamicAttributeFilters.map((filter) => {
                            const error = getFieldError(`attributes.${filter.id}`);
                            return (
                                <div key={filter.id} data-invalid={Boolean(error)}>
                                    {renderAttributeField(filter, getAttributeValue(attributes, filter.id) ?? filter.defaultValue, error, updateAttribute)}
                                </div>
                            );
                        })}
                    </div>
                </fieldset>
            ) : null}

            {requiresScreenSize && (
                <fieldset disabled={isEditMode} className="w-full border-0 p-0 m-0">
                    <Field id={sizeId} label="Screen Size" labelClassName="text-caption sm:text-small font-medium text-foreground-secondary" error={screenSizeError as string} className={cn(isEditMode && "opacity-60 cursor-not-allowed")}>
                        <div className="flex flex-wrap gap-2 mt-1">
                            {availableSizes.map((size, index) => {
                                const isSelected = screenSize === size;
                                return (
                                    <button
                                        key={size}
                                        id={index === 0 ? sizeId : undefined}
                                        aria-invalid={Boolean(screenSizeError)}
                                        aria-describedby={screenSizeError ? `error-${sizeId}` : undefined}
                                        type="button"
                                        disabled={isEditMode}
                                        onClick={() => onScreenSizeChange(size)}
                                        aria-pressed={isSelected}
                                        className={cn(
                                            "h-8 sm:h-9 px-3 sm:px-4 rounded-xl border text-caption sm:text-small font-medium transition-all duration-200 cursor-pointer select-none",
                                            isSelected
                                                ? "bg-primary border-primary text-primary-foreground font-medium shadow-sm"
                                                : "bg-card border-border text-foreground-secondary hover:border-primary/40 hover:bg-muted/30",
                                            isEditMode && "cursor-not-allowed opacity-60"
                                        )}
                                    >
                                        {size}
                                    </button>
                                );
                            })}
                        </div>
                    </Field>
                </fieldset>
            )}

        </div>
    );
}

const getAttributeValue = (attributes: unknown, id: string): unknown => {
    if (!attributes || typeof attributes !== "object") return undefined;
    return (attributes as Record<string, unknown>)[id];
};
