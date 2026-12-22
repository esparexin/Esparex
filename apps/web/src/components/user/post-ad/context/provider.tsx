"use client";
import { useEffect, useCallback, useMemo, ReactNode } from "react";
import type { UserListing } from "@/lib/api/user/listings/normalizer";
import { sanitizeMongoObjectId } from "@esparex/shared";
import { usePostAdForm } from "@/hooks/usePostAdForm";
import { usePostAdAiGeneration } from "../hooks/usePostAdAiGeneration";
import { usePostAdStepNavigation } from "../hooks/usePostAdStepNavigation";
import { usePostAdSparePartSelection } from "../hooks/usePostAdSparePartSelection";
import { usePostAdSubmissionFlow } from "../hooks/usePostAdSubmissionFlow";
import { CategoryChangeDialog } from "../CategoryChangeDialog";
import { PostAdContextShell } from "./context";
import type { PostAdCatalogState, PostAdLocationState, PostAdImagesState, PostAdFlowState, PostAdStateContextType, PostAdActionContextType } from "./types";
import { usePostAdFormState } from './usePostAdFormState';

export function PostAdProvider(props: {
    children: ReactNode; editAdId?: string; formHook: ReturnType<typeof usePostAdForm>;
}) {
    const draft = usePostAdFormState(props);
    const {
        children, form, register, control, errors, watch, setValue, trigger, loadError, setLoadError,
        formError, setFormError, userHasInteracted, setUserHasInteracted, stepValidationAttempts,
        setStepValidationAttempts,
    } = draft;
    const {
        dynamicCategories, categoryMap, brandMap, availableBrands,
        availableModels, availableSizes, loadBrandsForCategory, loadModelsForBrand, refreshBrands,
        brandsError, isLoadingBrands, isLoadingModels, brandActiveCategoryId, availableSpareParts,
        isLoadingSpareParts, sparePartsError, loadSparePartsForCategory, sparePartActiveCategoryId,
        categorySchema, loadCategorySchema,
    } = draft;
    const {
        imagesHook, isEditMode, mode, setMode, listingId,
        setListingId, currentStep, setCurrentStep, setOriginalAdStatus, isLocationLocked, isLoading,
        setIsLoading, brandIsPending, submittedAd, setSubmittedAd, listingImages, setListingImages,
    } = draft;
    const {
        listingLocation, setLocation, coordinates, locationDisplay, requiresScreenSize,
        handleCategoryChange, handleBrandChange, handleModelChange, clearCategoryDependents,
    } = draft;

    const { restored } = props.formHook;
    const restoredBrand = restored ? form.watch("brandId") : undefined;
    useEffect(() => {
        if (restoredBrand) void loadModelsForBrand(restoredBrand);
    }, [restoredBrand, loadModelsForBrand]);

    // Catalog hydration effect:
    // When categoryId is populated (e.g. restored from localStorage draft or initial props),
    // trigger dependent catalog queries if they have not yet loaded for this category.
    const watchedCategoryId = form.watch("categoryId") || form.watch("category");
    useEffect(() => {
        if (!watchedCategoryId) return;
        const normalizedCatId = sanitizeMongoObjectId(watchedCategoryId) || watchedCategoryId;
        if (!normalizedCatId) return;

        if (sparePartActiveCategoryId !== normalizedCatId) {
            void loadSparePartsForCategory(normalizedCatId);
        }
        if (brandActiveCategoryId !== normalizedCatId) {
            void loadBrandsForCategory(normalizedCatId);
        }
        if (categorySchema?.categoryId !== normalizedCatId) {
            void loadCategorySchema(normalizedCatId);
        }
    }, [
        watchedCategoryId,
        sparePartActiveCategoryId,
        brandActiveCategoryId,
        categorySchema?.categoryId,
        loadSparePartsForCategory,
        loadBrandsForCategory,
        loadCategorySchema,
    ]);

    const initializeFromListing = useCallback(async (data: UserListing) => {
        setMode('edit'); setListingId(String(data.id || (data as { _id?: string })._id || "")); setCurrentStep(2);
        if (setOriginalAdStatus && data.status) setOriginalAdStatus(data.status);
        clearCategoryDependents();
        const categoryId = data.categoryId || data.category;
        setValue("categoryId", categoryId); setValue("category", categoryId); setValue("brand", typeof data.brandName === "string" ? data.brandName : ""); setValue("brandId", data.brandId || "");
        setValue("model", typeof data.modelName === "string" ? data.modelName : ""); setValue("modelId", data.modelId || "");
        setValue("title", data.title || ""); setValue("description", data.description || ""); setValue("price", Number(data.price) || 0); setValue("screenSize", data.screenSize || "");
        if (categoryId) { const p: Promise<unknown>[] = [loadBrandsForCategory(categoryId), loadSparePartsForCategory(categoryId)]; if (data.brandId) p.push(loadModelsForBrand(data.brandId, categoryId)); await Promise.all(p); }
        if (data.location) setValue("location", { city: data.location.city, state: data.location.state, display: data.location.display, coordinates: data.location.coordinates, locationId: (data.location.locationId as string) || (data.location as { id?: string }).id || undefined });
        if (Array.isArray(data.images)) { const mappedIds = data.images.map((url: string) => ({ id: crypto.randomUUID(), preview: url, isRemote: true })); setListingImages(mappedIds); setValue("images", mappedIds.map((i) => i.preview)); }

        // Pre-populate selected spare parts from the persisted listing data
        const resolvedSparePartIds: string[] = (() => {
            if (Array.isArray(data.sparePartIds) && data.sparePartIds.length > 0) {
                return data.sparePartIds.filter((id): id is string => typeof id === 'string' && id.length > 0);
            }
            if (Array.isArray(data.spareParts) && data.spareParts.length > 0) {
                return data.spareParts
                    .map((part) => {
                        if (typeof part === 'string') return part;
                        if (part && typeof part === 'object') {
                            const rec = part as Record<string, unknown>;
                            return typeof rec.id === 'string' ? rec.id : typeof rec._id === 'string' ? rec._id : null;
                        }
                        return null;
                    })
                    .filter((id): id is string => typeof id === 'string' && id.length > 0);
            }
            return [];
        })();
        if (resolvedSparePartIds.length > 0) {
            setValue("spareParts", resolvedSparePartIds, { shouldDirty: false });
        }

        setIsLoading(false);
    }, [setCurrentStep, setIsLoading, setListingId, setMode, setOriginalAdStatus, clearCategoryDependents, setValue, loadBrandsForCategory, loadSparePartsForCategory, loadModelsForBrand, setListingImages]);

    const resetToCreateMode = useCallback(() => { setMode('create'); setListingId(undefined); setCurrentStep(1); form.reset(); imagesHook.setListingImages([]); setSubmittedAd(null); }, [form, imagesHook, setCurrentStep, setListingId, setMode, setSubmittedAd]);
    const { generateDescription, isGeneratingAI, isAiAvailable, aiCache } = usePostAdAiGeneration(form, categoryMap, availableSpareParts, setFormError);
    const { toggleAllSpareParts, toggleSparePart } = usePostAdSparePartSelection(form, availableSpareParts);
    const { nextStep, prevStep } = usePostAdStepNavigation({ form, currentStep, setCurrentStep, setStepValidationAttempts, requiresScreenSize, categoryFilters: categorySchema?.filters ?? [], trigger, availableSpareParts });
    const { submitAd, isSubmitting } = usePostAdSubmissionFlow({
        categorySchema,
        form,
        listingImages,
        clearDraft: props.formHook.clearDraft,
        isEditMode,
        editAdId: listingId,
        isLocationLocked,
        setFormError,
        setSubmittedAd,
    });

    const catalogState = useMemo<PostAdCatalogState>(() => ({ dynamicCategories, categoryMap, availableBrands, brandMap, availableModels, availableSizes, availableSpareParts, isLoadingSpareParts, categorySchema, requiresScreenSize, sparePartsError, brandsError, brandIsPending, isLoadingBrands, isLoadingModels, sparePartActiveCategoryId }), [dynamicCategories, categoryMap, availableBrands, brandMap, availableModels, availableSizes, availableSpareParts, isLoadingSpareParts, categorySchema, requiresScreenSize, sparePartsError, brandsError, brandIsPending, isLoadingBrands, isLoadingModels, sparePartActiveCategoryId]);
    const locationState = useMemo<PostAdLocationState>(() => ({ listingLocation, locationDisplay: locationDisplay || "", coordinates, isLocationLocked }), [listingLocation, locationDisplay, coordinates, isLocationLocked]);
    const imagesState = useMemo<PostAdImagesState>(() => ({ listingImages, isUploadingImages: imagesHook.isUploadingImages, imageUploadError: imagesHook.imageUploadError }), [listingImages, imagesHook.isUploadingImages, imagesHook.imageUploadError]);
    const flowState = useMemo<PostAdFlowState>(() => ({ currentStep, stepValidationAttempts, isLoading, isGeneratingAI, isAiAvailable, aiCache, isSubmitting, isEditMode, userHasInteracted, loadError, formError, submittedAd, form, control, errors, mode, listingId }), [currentStep, stepValidationAttempts, isLoading, isGeneratingAI, isAiAvailable, aiCache, isSubmitting, isEditMode, userHasInteracted, loadError, formError, submittedAd, form, control, errors, mode, listingId]);
    const stateValue = useMemo<PostAdStateContextType>(() => ({ ...flowState, ...catalogState, ...locationState, ...imagesState }), [flowState, catalogState, locationState, imagesState]);

    const actionValue = useMemo<PostAdActionContextType>(() => ({ setCurrentStep, nextStep, prevStep, handleCategoryChange, handleBrandChange, handleModelChange, toggleSparePart, toggleAllSpareParts, addImages: imagesHook.addImages, removeImage: imagesHook.removeImage, setMainImage: imagesHook.setMainImage, reorderImages: imagesHook.reorderImages, setLocation, loadBrandsForCategory, loadModelsForBrand, loadSparePartsForCategory, loadCategorySchema, refreshBrands, generateDescription, submitAd, setUserHasInteracted, setLoadError, setFormError, setImageUploadError: imagesHook.setImageUploadError, setSubmittedAd, setValue, register, watch, initializeFromListing, resetToCreateMode }), [setCurrentStep, nextStep, prevStep, handleCategoryChange, handleBrandChange, handleModelChange, toggleSparePart, toggleAllSpareParts, imagesHook.addImages, imagesHook.removeImage, imagesHook.setMainImage, imagesHook.reorderImages, setLocation, loadBrandsForCategory, loadModelsForBrand, loadSparePartsForCategory, loadCategorySchema, refreshBrands, generateDescription, submitAd, setUserHasInteracted, setLoadError, setFormError, imagesHook.setImageUploadError, setSubmittedAd, setValue, register, watch, initializeFromListing, resetToCreateMode]);

    return (
        <PostAdContextShell catalogState={catalogState} locationState={locationState} imagesState={imagesState} flowState={flowState} actionValue={actionValue} stateValue={stateValue}>
            {children}
            {draft.pendingChange && (
                <CategoryChangeDialog change={draft.pendingChange} onClose={() => draft.setPendingChange(null)} />
            )}
        </PostAdContextShell>
    );
}
