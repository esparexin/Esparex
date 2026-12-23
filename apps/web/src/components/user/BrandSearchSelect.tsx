"use client";

import { Button, FormError } from "@esparex/ui";
import { useMemo } from "react";
import { EntitySearchCombobox } from "./EntitySearchCombobox";

interface BrandSearchSelectProps {
    brands: string[];
    brandMap: Record<string, { id?: string; _id?: string; name?: string } | undefined>;
    /** Currently selected brand display name or ObjectId. */
    value: string;
    /** Called with (brandId, brandName, requestId) on selection */
    onChange: (brandId: string, brandName: string, requestId?: string) => void;
    onProposeCustom?: (customBrandName: string) => void;
    onClear?: () => void;
    isCustom?: boolean;
    categoryId: string;
    disabled?: boolean;
    loading?: boolean;
    loadError?: string | null;
    onRetry?: () => Promise<void>;
    placeholder?: string;
    className?: string;
    id?: string;
    "aria-errormessage"?: string;
}

export function BrandSearchSelect({
    brands,
    brandMap,
    value,
    onChange,
    onProposeCustom,
    onClear,
    isCustom = false,
    disabled = false,
    loading = false,
    loadError,
    onRetry,
    placeholder = "Search brand...",
    className,
    id,
    "aria-errormessage": errorId,
}: BrandSearchSelectProps) {
    const selectedName = useMemo(() => {
        if (!value) return "";
        if (brandMap[value]) return value;
        const foundByEntry = Object.values(brandMap).find((b) => b?.id === value || b?._id === value);
        if (foundByEntry) return foundByEntry.name || value;
        return value;
    }, [value, brandMap]);

    return (
        <>
            <EntitySearchCombobox<string>
                id={id}
                errorId={errorId}
                items={brands}
                loading={loading}
                value={value}
                displayValue={selectedName}
                placeholder={placeholder}
                title="Select a Brand"
                emptyMessage="No matching brands found"
                disabled={disabled}
                isCustom={isCustom}
                className={className}
                getLabel={(brand) => brand}
                getId={(brand) => brandMap[brand]?.id ?? brandMap[brand]?._id ?? brand}
                onSelect={(brandName) => {
                    const id = brandMap[brandName]?.id ?? brandMap[brandName]?._id ?? brandName;
                    onChange(id, brandName);
                }}
                onProposeCustom={onProposeCustom}
                proposeType="brand"
                onClear={onClear || (() => onChange("", ""))}
            />
            {loadError && onRetry && (
                <div className="mt-2 space-y-2">
                    <FormError message={loadError} />
                    <Button type="button" variant="outline" disabled={loading} onClick={() => void onRetry()} className="w-full">
                        Try Again
                    </Button>
                </div>
            )}
        </>
    );
}
