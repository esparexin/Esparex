"use client";
import { TEXT_LIMITS } from "@esparex/contracts";
import { Field } from "@esparex/ui";
import { Input } from "@esparex/ui";
import { FormError } from "@esparex/ui";
import LocationSelector from "@/components/location/LocationSelector";
import { DeliveryChannelsSelector } from "./DeliveryChannelsSelector";
import { LocationRadiusSlider } from "./LocationRadiusSlider";
import { SmartAlertCategoryBrandModelFields } from "./SmartAlertCategoryBrandModelFields";
import { useAlertLocation } from './useAlertLocation';
import { useAlertLocationHandlers } from './useAlertLocationHandlers';

export function renderSmartAlertForm(alertLocationState: NonNullable<ReturnType<typeof useAlertLocation>>, alertLocationHandlersState: NonNullable<ReturnType<typeof useAlertLocationHandlers>>) {
    const {
        formData, updateFormData, errors, globalError, autoFocusCategory,
        categories, brands, models, isLoadingCategories, isLoadingBrands, isLoadingModels,
    } = alertLocationState;
    const { handleLocationSelect } = alertLocationHandlersState;
    return (
        <div className="flex-1 overflow-y-auto min-h-0 space-y-4 py-3 sm:py-4 px-1 pr-2 sm:pr-2.5 overscroll-contain">
            {/* Category, Brand, Model Sub-Module */}
            <SmartAlertCategoryBrandModelFields
                categories={categories}
                brands={brands}
                models={models}
                isLoadingCategories={isLoadingCategories}
                isLoadingBrands={isLoadingBrands}
                isLoadingModels={isLoadingModels}
                formData={formData}
                updateFormData={updateFormData}
                errors={errors}
                autoFocusCategory={autoFocusCategory}
            />

            <Field id="alert-keywords" label="Search Keywords" required={!formData.model} error={errors?.keywords}
                labelClassName="text-body font-semibold text-foreground-secondary"
                headerExtra={!formData.model && (
                    <span className="text-tiny font-normal tabular-nums text-foreground-subtle">
                        {(formData.keywords || "").length}/{TEXT_LIMITS.SMART_ALERT_KEYWORDS.MAX}
                    </span>
                )}
            >
                <Input
                    onBlur={alertLocationState.onKeywordsBlur}
                    disabled={Boolean(formData.model)}
                    placeholder={
                        formData.model
                            ? "Derived from selected Model"
                            : "Enter keywords (e.g., LED TV 55, OLED)"
                    }
                    className="h-11 rounded-xl text-body-lg md:text-body font-normal text-foreground border-border bg-card shadow-sm focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary disabled:bg-muted/50 disabled:text-foreground-subtle disabled:cursor-not-allowed placeholder:text-caption sm:placeholder:text-body"
                    value={formData.keywords || ""}
                    maxLength={TEXT_LIMITS.SMART_ALERT_KEYWORDS.MAX}
                    onChange={(e) => updateFormData({ keywords: e.target.value })}
                />
            </Field>

            {/* Location */}
            <Field label="Location" required error={errors?.location} labelClassName="text-body font-semibold">
                <LocationSelector
                    variant="inline"
                    currentDisplay={formData.location || undefined}
                    onLocationSelect={handleLocationSelect}
                />
            </Field>

            {/* Location Radius */}
            <LocationRadiusSlider
                value={formData.radiusKm}
                onChange={(km) => updateFormData({ radiusKm: km })}
                error={errors?.radiusKm}
            />

            {/* Delivery Channels Sub-Module */}
            <DeliveryChannelsSelector
                value={formData.notificationChannels}
                onChange={(channels) => updateFormData({ notificationChannels: channels })}
                error={errors?.notificationChannels}
            />

            {globalError && <FormError message={globalError} />}
        </div>
    );
}
