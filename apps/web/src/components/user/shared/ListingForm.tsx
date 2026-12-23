"use client";
import { Button, Field } from "@esparex/ui";
import { BrandSearchSelect } from "../BrandSearchSelect";
import { CatalogSelectDropdown } from "@/components/user/shared/CatalogSelectDropdown";
import { ListingTitleField, ListingPriceField, ListingDescriptionField, CategorySelectorGrid, getFirstFormErrorMessage } from "@/components/user/shared/ListingFormFields";
import { ListingModalLoading } from "@/components/user/shared/ListingModalLayout";
import { GenericPostForm } from "@/components/user/shared/GenericPostForm";
import { ListingSubmissionSuccessModal } from "@/components/user/shared/ListingSubmissionSuccessModal";
import { buildAccountListingRoute } from "@/lib/accountListingRoutes";
import { useListingFormModel } from './useListingFormModel';

export function ListingForm(...args: Parameters<typeof useListingFormModel>) {
    const listingFormModelState = useListingFormModel(...args);
    const {
        config, isEditMode, router, submitted, register, setValue, errors, categoryId, brandId,
        categoriesLoading, retryCategories, isLoadingBrands, isLoadingItems, catalogValue, titleVal, descVal, dynamicCategories, availableBrands,
        brandMap, brandsError, refreshBrands, availableItems, isFetchingData, handleCategorySelect, sharedProps,
    } = listingFormModelState;

    if (submitted) {
        return (
            <div className="flex items-center justify-center p-4">
                <ListingSubmissionSuccessModal
                    entityLabel={config.entityLabel}
                    isEditMode={isEditMode}
                    pendingActionLabel={`View Pending ${config.entityLabel}s`}
                    onPrimaryAction={() => void router.push("/")}
                    onSecondaryAction={() => void router.push(buildAccountListingRoute(config.pendingSection, "pending"))}
                />
            </div>
        );
    }

    if (isFetchingData) {
        return <ListingModalLoading />;
    }

    const catalogError = getFirstFormErrorMessage(errors[config.catalogFieldName]);

    return (
        <GenericPostForm
            {...sharedProps}
            submitDisabled={!isEditMode && (!categoryId || isLoadingItems || !availableItems.length)}
            submitLabel={isEditMode ? undefined : `Post ${config.entityLabel}`}
            title={isEditMode ? `Edit ${config.entityLabel}` : `Post ${config.entityLabel}`}
            maxImages={config.maxImages}
            formId={config.formId}
            priceSlot={categoryId ? <ListingPriceField name="price" /> : null}
        >
            {isEditMode && (
                <div className="rounded border border-warning/30 bg-warning/10 p-3 text-body text-foreground">
                    Category, brand, and type are locked for active listings. Update title, description, price, or photos below.
                </div>
            )}

            <Field label="Category" labelClassName="text-caption sm:text-small font-medium text-foreground-secondary" error={getFirstFormErrorMessage(errors.categoryId)}>
                {!dynamicCategories.length && !isEditMode && (
                    categoriesLoading ? <p role="status">Loading categories…</p> : (
                        <div className="flex items-center justify-between gap-2">
                            <p role="status">No categories available.</p>
                            <Button type="button" variant="outline" onClick={() => void retryCategories()}>Retry</Button>
                        </div>
                    )
                )}
                <CategorySelectorGrid
                    categories={dynamicCategories}
                    selectedCategoryId={categoryId}
                    onSelect={handleCategorySelect}
                    disabled={isEditMode}
                    defaultIcon={config.icon}
                />
            </Field>

            {categoryId && (
                <Field
                    label={config.catalogLabel}
                    labelClassName="text-caption sm:text-small font-medium text-foreground-secondary"
                    error={availableItems.length ? catalogError : undefined}
                >
                    {isLoadingItems ? (
                        <p role="status">Loading options…</p>
                    ) : availableItems.length === 0 && !isEditMode ? (
                        <div className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-caption text-foreground">
                            {config.catalogEmptyErrorMessage}
                        </div>
                    ) : (
                        <CatalogSelectDropdown
                            items={availableItems}
                            value={catalogValue || (config.catalogMultiSelect ? [] : "")}
                            onChange={(val) => setValue(config.catalogFieldName, val, { shouldValidate: true, shouldDirty: true })}
                            multiSelect={config.catalogMultiSelect}
                            placeholder={`Select ${config.catalogLabel}...`}
                            disabled={isEditMode}
                            error={catalogError}
                        />
                    )}
                </Field>
            )}

            {categoryId && (
                <Field label="Compatible brand (optional)" error={getFirstFormErrorMessage(errors.brandId)}>
                    <BrandSearchSelect
                        categoryId={categoryId}
                        brands={availableBrands}
                        brandMap={brandMap}
                        loading={isLoadingBrands}
                        loadError={brandsError}
                        onRetry={refreshBrands}
                        value={brandId}
                        onChange={(id) => setValue("brandId", id, { shouldValidate: true, shouldDirty: true })}
                        disabled={isEditMode}
                    />
                </Field>
            )}

            {categoryId && (
                <ListingTitleField
                    label={config.titleProps.label}
                    error={getFirstFormErrorMessage(errors.title)}
                    registerProps={register("title")}
                    placeholder={config.titleProps.placeholder}
                    valueLength={titleVal.length}
                    maxLength={config.titleProps.maxLength}
                />
            )}

            {categoryId && (
                <ListingDescriptionField
                    label={config.descriptionProps.label || "Description"}
                    error={getFirstFormErrorMessage(errors.description)}
                    registerProps={register("description")}
                    placeholder={config.descriptionProps.placeholder}
                    helperText={config.descriptionProps.helperText}
                    valueLength={descVal.length}
                    maxLength={config.descriptionProps.maxLength}
                />
            )}
        </GenericPostForm>
    );
}
