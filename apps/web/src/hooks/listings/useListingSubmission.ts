"use client";
import { focusFieldError } from "@/lib/formHelpers";
import { useRef, useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/hooks/queries/queryKeys";
import { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { useNavigation } from "@/context/NavigationContext";
import logger from "@/lib/logger";
import { notify } from "@/lib/feedback";
import type { ListingImage } from "@/types/listing";
import type { ListingLocation } from "@/types/listing";
import { sanitizeMongoObjectId } from "@esparex/shared";
import { toCanonicalGeoPoint } from "@esparex/shared";
import { z } from "zod";
import { generateIdempotencyKey } from "@/lib/listings/submissionUtils";
import { injectApiErrors } from "@/lib/injectApiErrors";
import { mapErrorToMessage } from "@/lib/errorMapper";
import { uploadListingImages } from './listingImageUpload';
import { validateListingPayload } from './listingPayloadValidation';
import { showSubmissionPolicyError } from './listingSubmissionErrors';

interface UseListingSubmissionProps<TFieldValues extends FieldValues, TResult = unknown> {
    form: UseFormReturn<TFieldValues>;
    listingImages: ListingImage[];
    isEditMode: boolean;
    schema: z.ZodTypeAny;
    partialSchema?: z.ZodTypeAny;
    submitFn: (payload: TFieldValues, options?: { idempotencyKey?: string }) => Promise<TResult>;
    onSuccess?: (result: TResult) => void;
    onError?: (error: string) => void;
}

type ListingSubmissionValues = FieldValues & {
    location?: Partial<ListingLocation>;
    images?: string[];
    category?: string;
    brand?: string;
    model?: string;
};

/**
 * 🚀 Unified Submission Hook for Listings
 * Handles validation, image uploads, and API calls.
 */
export function useListingSubmission<T extends ListingSubmissionValues, R = unknown>({
    form,
    listingImages,
    isEditMode,
    schema,
    partialSchema,
    submitFn,
    onSuccess,
    onError,
}: UseListingSubmissionProps<T, R>) {
    const queryClient = useQueryClient();
    const submitting = useRef(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [idempotencyKey, setIdempotencyKey] = useState(generateIdempotencyKey);
    const { setIsDirty } = useNavigation();

    const resetIdempotency = useCallback(() => setIdempotencyKey(generateIdempotencyKey()), []);

    const onValidSubmit = useCallback(async (data: T, overrideImages?: ListingImage[]) => {
        if (submitting.current) return null;
        submitting.current = true;
        setIsSubmitting(true);
        if (onError) onError("");

        const imagesToProcess = overrideImages || listingImages;

        try {
            if (imagesToProcess.length === 0) {
                form.setError("images" as Path<T>, {
                    type: "manual",
                    message: "Add at least one photo to continue.",
                });
                focusFieldError("images");
                return null;
            }
            form.clearErrors("images" as Path<T>);

            const finalImageUrls = await uploadListingImages(imagesToProcess);

            // 2. Payload Construction
            const location = data.location;
            const canonicalLocation = location ? {
                city: location.city || "",
                state: location.state || "",
                coordinates: toCanonicalGeoPoint(location.coordinates),
                locationId: sanitizeMongoObjectId(location.locationId) || undefined,
            } : undefined;

            const finalPayload = {
                ...data,
                images: finalImageUrls,
                location: canonicalLocation,
                // Remove UI-only fields if they exist
                category: undefined,
                brand: undefined,
                model: undefined,
            };

            // 3. Validation Check
            const activeSchema = (isEditMode && partialSchema) ? partialSchema : schema;
            if (!validateListingPayload(form, activeSchema, finalPayload)) return null;

            // 4. API Submission
            const result = await submitFn(finalPayload, {
                idempotencyKey: isEditMode ? undefined : idempotencyKey
            });

            if (!result) throw new Error("Submission failed. No result returned.");

            setIsDirty(false);
            void queryClient.invalidateQueries({ queryKey: queryKeys.listings.all });
            onSuccess?.(result);
            return result;

        } catch (e: unknown) {
            logger.error("[Submission] Failed:", e);

            if (showSubmissionPolicyError(e)) return null;

            // Inject API field-level errors into the form (highlights specific fields)
            const injected = form ? injectApiErrors(form, e) : false;
            const msg = mapErrorToMessage(e, "Submission failed. Please try again.");

            if (!injected) {
                if (onError) onError(msg);
                else notify.error(msg);
            }
            resetIdempotency();
        } finally {
            submitting.current = false;
            setIsSubmitting(false);
        }
        return null;
    }, [
        form, listingImages, isEditMode, schema, partialSchema,
        submitFn, onSuccess, onError, idempotencyKey, resetIdempotency, setIsDirty, queryClient
    ]);

    return {
        onValidSubmit,
        isSubmitting,
        idempotencyKey,
        resetIdempotency
    };
}
