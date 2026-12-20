"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { ListingPriceField } from "@/components/user/shared/ListingPriceField";
import { AdPayload as PostAdFormData } from "@/schemas/adPayload.schema";
import { useCallback, useRef } from "react";

export function PriceSection() {
    const previousPrice = useRef<PostAdFormData["price"]>(undefined);
    const { setValue, getValues } = useFormContext<PostAdFormData>();
    const isFree = useWatch({ name: "isFree" });

    const toggleFree = useCallback(() => {
        const nextVal = !isFree;
        if (nextVal) previousPrice.current = getValues("price");
        setValue("isFree", nextVal, { shouldDirty: true });
        setValue("price", nextVal ? 0 : previousPrice.current, {
            shouldDirty: true,
            shouldValidate: true,
        });
    }, [getValues, isFree, setValue]);

    return (
        <section className="space-y-4" aria-labelledby="price-heading">
            <h2 id="price-heading" className="sr-only">Price</h2>
            <ListingPriceField
                name="price"
                label="Set your price"
                required
                placeholder="Enter amount"
                showCurrencySymbol
                isFree={isFree}
                onToggleFree={toggleFree}
            />
        </section>
    );
}
