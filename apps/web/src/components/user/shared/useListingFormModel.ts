"use client";
import React from "react";
import { useForm, useWatch, type FieldValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useBrandCatalog } from "@/hooks/listings/useBrandCatalog";
import { useListingCategories } from "@/hooks/listings/useListingCategories";
import { useServiceTypeCatalog } from "@/hooks/listings/useServiceTypeCatalog";
import { useSparePartCatalog } from "@/hooks/listings/useSparePartCatalog";
import { useListingFormProps } from "@/components/user/shared/useListingFormProps";
import { useRouter } from "next/navigation";
import { useListingFormOrchestration } from "@/components/user/shared/useListingFormOrchestration";
import type { ListingFormConfig } from "./listingFormConfig";
import { LISTING_TYPE } from "@esparex/contracts";

export function useListingFormModel({ config, editId }: { config: ListingFormConfig; editId?: string }) {

    const isEditMode = Boolean(editId);
    const router = useRouter();
    const [submitted, setSubmitted] = React.useState(false);

    const form = useForm<FieldValues>({
        resolver: zodResolver(config.schema),
        mode: "onBlur",
        reValidateMode: "onChange",
        shouldFocusError: true,
        defaultValues: config.defaultValues,
    });

    const { register, control, setValue, setError, clearErrors, formState: { errors } } = form;

    const categoryId = useWatch({ control, name: "categoryId" }) || "";
    const brandId = useWatch({ control, name: "brandId" }) || "";
    const [selectedBrandIds, setSelectedBrandIds] = React.useState<string[]>(() => (brandId ? [brandId] : []));
    const [prevBrandId, setPrevBrandId] = React.useState(brandId);

    if (brandId !== prevBrandId) {
        setPrevBrandId(brandId);
        if (brandId && !selectedBrandIds.includes(brandId)) {
            setSelectedBrandIds((prev) => (prev.length === 0 ? [brandId] : prev));
        }
    }

    const catalogValue = useWatch({ control, name: config.catalogFieldName });
    const selectedCatalogIds = React.useMemo(() => {
        if (Array.isArray(catalogValue)) return catalogValue;
        return catalogValue ? [catalogValue] : [];
    }, [catalogValue]);

    const titleVal = useWatch({ control, name: "title" }) || "";
    const descVal = useWatch({ control, name: "description" }) || "";

    const { dynamicCategories, categoryMap } = useListingCategories({ listingType: config.listingType });
    const { availableBrands, brandMap, loadBrandsForCategory } = useBrandCatalog({
        categoryMap,
        includeScreenSizes: false,
    });

    const isService = config.listingType === LISTING_TYPE.SERVICE;
    const serviceCatalog = useServiceTypeCatalog();
    const sparePartCatalog = useSparePartCatalog({ listingType: LISTING_TYPE.SPARE_PART });

    const availableItems = isService
        ? serviceCatalog.availableServiceTypes
        : sparePartCatalog.availableSpareParts;

    const isLoadingItems = isService
        ? serviceCatalog.isLoadingServiceTypes
        : sparePartCatalog.isLoadingSpareParts;

    const loadCatalogItems = React.useCallback(async (catId: string) => {
        if (isService) {
            return serviceCatalog.loadServiceTypes(catId);
        } else {
            return sparePartCatalog.loadSparePartsForCategory(catId);
        }
    }, [isService, serviceCatalog, sparePartCatalog]);

    const { images, addImages, removeImage, isFetchingData, businessData, onValidSubmit, isSubmitting } = useListingFormOrchestration({
        config,
        form,
        editId,
        loadBrandsForCategory,
        loadCatalogItems,
        onSubmitted: () => setSubmitted(true),
    });

    const handleRemoveImage = React.useCallback((idOrIndex: string | number) => {
        if (typeof idOrIndex === 'number') {
            removeImage(idOrIndex);
            return;
        }
        const indexById = images.findIndex((img) => img.id === idOrIndex);
        if (indexById >= 0) {
            removeImage(indexById);
        } else {
            const parsedIndex = parseInt(idOrIndex, 10);
            if (!isNaN(parsedIndex)) {
                removeImage(parsedIndex);
            }
        }
    }, [images, removeImage]);

    React.useEffect(() => {
        if (!categoryId) {
            clearErrors(config.catalogFieldName);
            return;
        }
        if (isLoadingItems) return;
        if (availableItems.length === 0) {
            if (selectedCatalogIds.length > 0) {
                clearErrors(config.catalogFieldName);
                return;
            }
            setError(config.catalogFieldName, {
                type: "manual",
                message: config.catalogEmptyErrorMessage,
            });
        } else {
            clearErrors(config.catalogFieldName);
        }
    }, [categoryId, availableItems.length, isLoadingItems, selectedCatalogIds.length, setError, clearErrors, config.catalogFieldName, config.catalogEmptyErrorMessage]);

    const handleCategorySelect = (selectedCategoryId: string) => {
        setValue("categoryId", selectedCategoryId, { shouldValidate: true, shouldDirty: true });
        setValue("brandId", "", { shouldValidate: true, shouldDirty: true });
        setSelectedBrandIds([]);
        setValue(config.catalogFieldName, config.catalogMultiSelect ? [] : "", { shouldValidate: true, shouldDirty: true });
        void loadBrandsForCategory(selectedCategoryId);
        void loadCatalogItems(selectedCategoryId);
    };

    const sharedProps = useListingFormProps({
        form,
        images,
        onImageUpload: addImages,
        onImageRemove: handleRemoveImage,
        isEditMode,
        isSubmitting,
        onValidSubmit,
        businessData,
    });

    return {
        config, isEditMode, router, submitted, register, setValue, errors, categoryId, selectedBrandIds,
        setSelectedBrandIds, catalogValue, titleVal, descVal, dynamicCategories, availableBrands,
        brandMap, availableItems, isFetchingData, handleCategorySelect, sharedProps,
    };
}
