import { useCallback } from "react";
import { UserListing } from "@/lib/api/user/listings/normalizer";
import { useListingSubmission } from "@/hooks/listings/useListingSubmission";
import { AdPayload as PostAdFormData } from "@/schemas/adPayload.schema";
import {
    AdPayloadSchema as postAdSchema,
    PartialAdPayloadSchema as partialAdSchema,
} from "@/schemas/adPayload.schema";
import { UseFormReturn } from "react-hook-form";
import { ListingImage } from "@/types/listing";
import { createAdListing, updateAdListing } from "@/lib/api/user/listings/postingAPI";
import { trackPostAdEvent } from "@/lib/analytics/trackPostAd";
import {
    buildPostAdEditPayload,
    buildPostAdIdentityPatch,
} from "@/lib/listings/postingFormNormalization";

import type { CategorySchemaType } from "@/hooks/listings/catalogShared";
import { getVisibleAttributeFilters } from "../steps/common/attribute-fields";

interface UsePostAdSubmissionFlowProps {
    categorySchema?: CategorySchemaType | null;
    form: UseFormReturn<PostAdFormData>;
    listingImages: ListingImage[];
    clearDraft: () => void;
    isEditMode: boolean;
    editAdId?: string;
    isLocationLocked: boolean;
    setFormError: (message: string | null) => void;
    setSubmittedAd: (ad: UserListing | null) => void;
}

export function usePostAdSubmissionFlow({
    categorySchema,
    form,
    listingImages,
    clearDraft,
    isEditMode,
    editAdId,
    isLocationLocked,
    setFormError,
    setSubmittedAd,
}: UsePostAdSubmissionFlowProps) {
    const buildEditAdPayload = useCallback((payload: PostAdFormData) => {
        return buildPostAdEditPayload(payload, isLocationLocked);
    }, [isLocationLocked]);

    const normalizeIdentityFieldsBeforeSubmit = useCallback(() => {
        const nextValues = buildPostAdIdentityPatch({
            categoryId: form.getValues("categoryId"),
            category: form.getValues("category"),
            brandId: form.getValues("brandId"),
            modelId: form.getValues("modelId"),
            spareParts: form.getValues("spareParts"),
        });

        (Object.entries(nextValues) as Array<[keyof PostAdFormData, PostAdFormData[keyof PostAdFormData]]>).forEach(([field, value]) => {
            const currentValue = form.getValues(field as keyof PostAdFormData);
            const hasChanged = Array.isArray(value)
                ? JSON.stringify(currentValue ?? []) !== JSON.stringify(value)
                : String(currentValue ?? "") !== String(value ?? "");

            if (hasChanged) {
                form.setValue(field, value, {
                    shouldValidate: false,
                    shouldDirty: false,
                });
            }
        });
    }, [form]);

    const submitAdApiCall = useCallback((payload: PostAdFormData, options?: { idempotencyKey?: string }): Promise<UserListing> => {
        trackPostAdEvent({ event: "publish_clicked", metadata: { isEditMode } });
        let attributes = payload.attributes;
        if (attributes && categorySchema && categorySchema.categoryId === payload.categoryId) {
            const visible = new Set(getVisibleAttributeFilters(categorySchema, attributes).map(filter => filter.id));
            attributes = Object.fromEntries(Object.entries(attributes).filter(([id]) => visible.has(id)));
        }
        const rawPayload: unknown = { ...payload, attributes };
        const listingData = rawPayload as Partial<UserListing>;
        const result = (isEditMode && editAdId)
            ? updateAdListing(editAdId, buildEditAdPayload(payload) as Partial<UserListing>)
            : createAdListing(listingData, options);
        return result as Promise<UserListing>;
    }, [buildEditAdPayload, categorySchema, editAdId, isEditMode]);

    const handleSuccess = useCallback((ad: UserListing) => {
        trackPostAdEvent({ event: "publish_success", metadata: { adId: ad.id } });
        if (!isEditMode) {
            clearDraft();
        }
        setSubmittedAd(ad);
    }, [clearDraft, setSubmittedAd, isEditMode]);

    const handleError = useCallback((error: string | null) => {
        if (error) {
            trackPostAdEvent({ event: "publish_failure", metadata: { error } });
        }
        setFormError(error);
    }, [setFormError]);

    const { onValidSubmit, isSubmitting } = useListingSubmission({
        form,
        listingImages,
        isEditMode,
        schema: postAdSchema,
        partialSchema: partialAdSchema,
        submitFn: submitAdApiCall,
        onSuccess: handleSuccess,
        onError: handleError,
    });

    const submitAd = useCallback(async (): Promise<void> => {
        normalizeIdentityFieldsBeforeSubmit();
        await form.handleSubmit((data) => onValidSubmit(data))();
    }, [normalizeIdentityFieldsBeforeSubmit, form, onValidSubmit]);

    return {
        submitAd,
        isSubmitting,
    };
}
