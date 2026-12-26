"use client";

import { FieldValues, UseFormReturn } from "react-hook-form";
import { 
    createRemoteListingImages,
} from "./listingFormShared";
import { useBusiness } from "@/hooks/useBusiness";
import { useAuth } from "@/context/AuthContext";
import { buildGenericListingEditResetValues } from "@/lib/listings/postingFormNormalization";
import { useListingEditPreload } from "./useListingEditPreload";

import { useListingImages } from "@/hooks/listings/useListingImages";

interface UseGenericListingFormProps<T extends FieldValues> {
    form: UseFormReturn<T>;
    maxImages: number;
    editId?: string;
    onDataLoaded?: (payload: Record<string, unknown>) => Promise<void> | void;
}

export function useGenericListingForm<T extends FieldValues>({
    form,
    editId,
    maxImages,
    onDataLoaded,
}: UseGenericListingFormProps<T>) {
    const { user } = useAuth();
    const { businessData } = useBusiness(user, undefined, {
        includeStats: false,
    });
    const {
        listingImages: images,
        setListingImages: setImages,
        addImages,
        removeImage,
    } = useListingImages({
        maxImages,
    });
    const editLoad = useListingEditPreload(editId, async listing => {
        setImages(createRemoteListingImages(listing.images));
        const payload = { ...listing };
        if (onDataLoaded) {
            await onDataLoaded(payload);
            return;
        }
        form.reset(buildGenericListingEditResetValues(payload) as Parameters<typeof form.reset>[0]);
    });

    return {
        images,
        setImages,
        addImages,
        removeImage,
        ...editLoad,
        businessData,
    };
}
