"use client";
import { Label } from "@esparex/ui";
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
        formData, updateFormData, errors, globalError, autoFocusCategory, radiusRef, locationWrapperRef,
        categories, brands, models, isLoadingCategories, isLoadingBrands, isLoadingModels,
    } = alertLocationState;
    const { handleLocationSelect, handleLocationFocus } = alertLocationHandlersState;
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

            {/* Search Keywords */}
            <div>
                <div className="flex items-center justify-between mb-1.5">
                    <Label htmlFor="alert-keywords" className="text-body font-semibold text-foreground-secondary">
                        Search Keywords {!formData.model && <span className="text-destructive">*</span>}
                    </Label>
                    <span className="text-tiny font-normal tabular-nums text-foreground-subtle">
                        {(formData.keywords || "").length}/150
                    </span>
                </div>
                <Input
                    id="alert-keywords"
                    disabled={Boolean(formData.model)}
                    placeholder={
                        formData.model
                            ? "Derived from selected Model"
                            : "Enter keywords (e.g., LED TV 55, OLED)"
                    }
                    className="h-11 rounded-xl text-body-lg md:text-body font-normal text-foreground border-border bg-card shadow-sm focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary disabled:bg-muted/50 disabled:text-foreground-subtle disabled:cursor-not-allowed placeholder:text-caption sm:placeholder:text-body"
                    value={formData.keywords || ""}
                    maxLength={150}
                    onChange={(e) => updateFormData({ keywords: e.target.value })}
                />
                <FormError message={errors?.keywords} />
            </div>

            {/* Location */}
            <div ref={locationWrapperRef} onFocusCapture={handleLocationFocus}>
                <Label htmlFor="alert-location" className="text-body font-semibold text-foreground-secondary mb-1.5 block">
                    Location <span className="text-destructive">*</span>
                </Label>
                <LocationSelector
                    variant="inline"
                    currentDisplay={formData.location || undefined}
                    onLocationSelect={handleLocationSelect}
                />
                <FormError message={errors?.location} />
            </div>

            {/* Location Radius */}
            <div ref={radiusRef}>
                <LocationRadiusSlider
                    value={formData.radiusKm}
                    onChange={(km) => updateFormData({ radiusKm: km })}
                    error={errors?.radiusKm}
                />
            </div>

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
