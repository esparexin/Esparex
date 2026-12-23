"use client";

import { useMemo, useEffect, useCallback } from "react";
import { EntitySearchCombobox } from "./EntitySearchCombobox";
import { usePostAdCatalog, usePostAdAction } from "@/components/user/post-ad/context";
import type { DeviceModel } from "@/lib/api/user/masterData";

interface ModelSearchSelectProps {
    brandId: string;
    brandName?: string;
    categoryId: string;
    value: string;
    modelDisplayName?: string;
    onChange: (modelId: string, modelName: string, requestId?: string) => void;
    onProposeCustom?: (customModelName: string) => void;
    onClear?: () => void;
    isCustom?: boolean;
    onBrandResolved?: (brandId: string, brandName: string) => void;
    disabled?: boolean;
    placeholder?: string;
    className?: string;
    id?: string;
}

export function ModelSearchSelect({
    brandId,
    categoryId,
    value,
    modelDisplayName = "",
    onChange,
    onProposeCustom,
    onClear,
    isCustom = false,
    disabled = false,
    placeholder = "Search model",
    className,
    id,
}: ModelSearchSelectProps) {
    const { availableModels, isLoadingModels } = usePostAdCatalog();
    const { loadModelsForBrand } = usePostAdAction();

    const selectedModel = useMemo(() => {
        return availableModels.find((m) => m.id === value || m._id === value);
    }, [availableModels, value]);

    const selectedName = selectedModel?.name || modelDisplayName || value || "";

    const handleSearchChange = useCallback((search: string) => {
        const query = search.trim();
        if (brandId) void loadModelsForBrand(brandId, categoryId, query.length >= 2 ? query : undefined);
    }, [brandId, categoryId, loadModelsForBrand]);

    useEffect(() => {
        if (brandId) {
            void loadModelsForBrand(brandId, categoryId);
        }
    }, [brandId, categoryId, loadModelsForBrand]);

    return (
        <EntitySearchCombobox<DeviceModel>
            id={id}
            items={availableModels}
            loading={isLoadingModels}
            value={value}
            displayValue={selectedName}
            placeholder={placeholder}
            title="Select a Model"
            emptyMessage="No matching models found"
            disabled={disabled}
            isCustom={isCustom}
            className={className}
            getLabel={(m) => m.name}
            getId={(m) => String(m.id || m._id)}
            onSearchChange={handleSearchChange}
            onSelect={(m) => {
                const id = String(m.id || m._id);
                onChange(id, m.name);
            }}
            onProposeCustom={onProposeCustom}
            proposeType="model"
            onClear={onClear || (() => onChange("", ""))}
        />
    );
}
