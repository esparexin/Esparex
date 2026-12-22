"use client";
import { useState, useEffect, useCallback, ReactNode } from "react";
import type { UserListing } from "@/lib/api/user/listings/normalizer";
import type { ListingImage, ListingLocation } from "@/types/listing";
import type { AdPayload as PostAdFormData } from "@/schemas/adPayload.schema";
import { normalizeOptionalObjectId } from "@/lib/normalizeOptionalObjectId";
import { useNavigation } from "@/context/NavigationContext";
import { LISTING_TYPE } from "@esparex/contracts";
import { useBrandCatalog } from "@/hooks/listings/useBrandCatalog";
import { useCategorySchemaCatalog } from "@/hooks/listings/useCategorySchemaCatalog";
import { useListingCategories } from "@/hooks/listings/useListingCategories";
import { useListingImages } from "@/hooks/listings/useListingImages";
import { useListingLocation } from "@/hooks/listings/useListingLocation";
import { useSparePartCatalog } from "@/hooks/listings/useSparePartCatalog";
import { usePostAdForm } from "@/hooks/usePostAdForm";
import { useCategoryDependents } from "../hooks/useCategoryDependents";

export function usePostAdFormState({
    children, editAdId, formHook,
}: {
    children: ReactNode; editAdId?: string; formHook: ReturnType<typeof usePostAdForm>;
}) {

    const { form, register, control, errors, watch, setValue, trigger } = formHook;
    const [loadError, setLoadError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [userHasInteracted, setUserHasInteracted] = useState(false);
    const [stepValidationAttempts, setStepValidationAttempts] = useState<Record<number, boolean>>({});

    const categoryCatalog = useListingCategories({ listingType: LISTING_TYPE.AD, onError: setFormError });
    const brandCatalog = useBrandCatalog({ categoryMap: categoryCatalog.categoryMap, onError: setFormError });
    const sparePartCatalog = useSparePartCatalog({ listingType: LISTING_TYPE.AD, onError: setFormError });
    const categorySchemaCatalog = useCategorySchemaCatalog();
    const { dynamicCategories, categoryMap } = categoryCatalog;
    const { brandMap, availableBrands, availableModels, availableSizes, loadBrandsForCategory, loadModelsForBrand, refreshBrands, brandsError, isLoadingBrands, isLoadingModels, activeCategoryId: brandActiveCategoryId } = brandCatalog;
    const { availableSpareParts, isLoadingSpareParts, sparePartsError, loadSparePartsForCategory, activeCategoryId: sparePartActiveCategoryId } = sparePartCatalog;
    const { categorySchema, loadCategorySchema } = categorySchemaCatalog;

    const handleImagesChange = useCallback((images: ListingImage[]) => {
        const next = images.map((img) => img.preview);
        const current = Array.isArray(form.getValues("images")) ? form.getValues("images") as string[] : [];
        const isSync = current.length === next.length && current.every((v, i) => v === next[i]);
        if (isSync) return;
        setValue("images", next, { shouldValidate: true, shouldDirty: true, shouldTouch: true });
    }, [form, setValue]);

    const imagesHook = useListingImages({ onImagesChange: handleImagesChange });

    const handleLocationChange = useCallback((location: ListingLocation | null) => {
        setValue("location", location as PostAdFormData["location"], { shouldValidate: true, shouldDirty: true });
    }, [setValue]);

    const locationHook = useListingLocation({ onLocationChange: handleLocationChange });
    const isEditMode = !!editAdId;
    const [mode, setMode] = useState<'create' | 'edit'>(isEditMode ? 'edit' : 'create');
    const [listingId, setListingId] = useState<string | undefined>(editAdId);
    const [currentStep, setCurrentStep] = useState(isEditMode ? 2 : 1);
    const [originalAdStatus, setOriginalAdStatus] = useState<string | null>(null);
    const isLocationLocked = isEditMode && (originalAdStatus === 'live' || originalAdStatus === 'pending');
    const [isLoading, setIsLoading] = useState(isEditMode);
    const [brandIsPending, setBrandIsPending] = useState(false);
    const [submittedAd, setSubmittedAd] = useState<UserListing | null>(null);
    const { listingImages, setListingImages } = imagesHook;
    const { listingLocation, setLocation, coordinates, locationDisplay } = locationHook;
    const { requiresScreenSize, handleCategoryChange, handleBrandChange, handleModelChange, pendingChange, setPendingChange, clearCategoryDependents } = useCategoryDependents({
        form, categoryMap, brandMap, setFormError, setBrandIsPending, loadBrandsForCategory, loadSparePartsForCategory, loadCategorySchema, loadModelsForBrand
    });
    const { setIsDirty } = useNavigation();

    useEffect(() => {
        // After a successful submission, the success modal becomes the terminal UI.
        // The navigation guard must remain disabled until resetToCreateMode() starts a fresh session.
        if (submittedAd) {
            setIsDirty(false);
            return;
        }
        setIsDirty(form.formState.isDirty || listingImages.length > 0);
    }, [form.formState.isDirty, listingImages.length, setIsDirty, submittedAd]);
    useEffect(() => { return () => setIsDirty(false); }, [setIsDirty]);

    useEffect(() => {
        // Guard 1: Skip while spare parts are loading for the current category.
        if (isLoadingSpareParts) return;
        // Guard 2: Skip if the spare part catalog has not yet loaded data for the
        // currently selected category. This prevents pruning valid spare parts that
        // were selected in a previous category context, or incorrectly pruning
        // during rapid category switches when the catalog is mid-flight.
        const selectedCategoryId = form.getValues("categoryId") || form.getValues("category");
        if (!sparePartActiveCategoryId || !selectedCategoryId || sparePartActiveCategoryId !== selectedCategoryId) return;
        // Guard 3: Nothing to prune if available list is empty (e.g. no spare parts for category).
        if (availableSpareParts.length === 0) return;
        const currentParts = (form.getValues("spareParts") || []) as string[];
        if (currentParts.length === 0) return;
        const validIds = new Set(availableSpareParts.map((p) => normalizeOptionalObjectId(p.id)).filter((id): id is string => Boolean(id)));
        const next = currentParts.filter((id) => validIds.has(id));
        if (next.length !== currentParts.length) form.setValue("spareParts", next, { shouldDirty: true });
    }, [availableSpareParts, isLoadingSpareParts, sparePartActiveCategoryId, form]);

    return {
        children, form, register, control, errors, watch, setValue, trigger, loadError, setLoadError,
        formError, setFormError, userHasInteracted, setUserHasInteracted, stepValidationAttempts,
        setStepValidationAttempts, dynamicCategories, categoryMap, brandMap, availableBrands,
        availableModels, availableSizes, loadBrandsForCategory, loadModelsForBrand, refreshBrands,
        brandsError, isLoadingBrands, isLoadingModels, brandActiveCategoryId, availableSpareParts,
        isLoadingSpareParts, sparePartsError, loadSparePartsForCategory, sparePartActiveCategoryId,
        categorySchema, loadCategorySchema, imagesHook, isEditMode, mode, setMode, listingId,
        setListingId, currentStep, setCurrentStep, setOriginalAdStatus, isLocationLocked, isLoading,
        setIsLoading, brandIsPending, submittedAd, setSubmittedAd, listingImages, setListingImages,
        listingLocation, setLocation, coordinates, locationDisplay, requiresScreenSize,
        handleCategoryChange, handleBrandChange, handleModelChange, pendingChange, setPendingChange, clearCategoryDependents,
    };
}
