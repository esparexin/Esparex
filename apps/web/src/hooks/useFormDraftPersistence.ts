"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import type { UseFormReturn, FieldValues, Path, PathValue } from "react-hook-form";
import { generateIdempotencyKey } from "@/lib/listings/submissionUtils";
import { readDraft, getPostAdDraftKey, getBusinessDraftKey, type DraftStorageEnvelope, DRAFT_VERSION } from './draftStorage';

export { type DraftStorageEnvelope, getBusinessDraftKey } from './draftStorage';
const excluded = ["idProof", "businessProof", "certificates", "images"];

export function useFormDraftPersistence<TFieldValues extends FieldValues>({
    form,
    userId,
    enabled = true,
    domain = "business",
    nonPersistedFields = excluded,
}: {
    form: UseFormReturn<TFieldValues>;
    userId?: string | null;
    domain?: "business" | "post-ad";
    enabled?: boolean;
    nonPersistedFields?: Array<keyof TFieldValues | string>;
}) {
    const storage = domain === "post-ad" ? "localStorage" : "sessionStorage";
    const storageKey = domain === "post-ad" ? getPostAdDraftKey(userId ?? "") : getBusinessDraftKey(userId);
    const [initialDraft] = useState(() => enabled ? readDraft(storage, storageKey) : undefined);
    const [idempotencyKey, setIdempotencyKey] = useState<string>(() => initialDraft?.idempotencyKey || generateIdempotencyKey());
    const isRestoringRef = useRef(false);

    const clearDraft = useCallback(() => {
        try {
            if (enabled && typeof window !== "undefined") {
                window[storage].removeItem(storageKey);
            }
        } catch {
            // Ignore storage revocation errors
        }
    }, [enabled, storage, storageKey]);

    // Restore draft on mount
    useEffect(() => {
        if (!enabled || typeof window === "undefined") return;

        try {
            const envelope = domain === "post-ad" ? initialDraft : readDraft(storage, storageKey);
            if (!envelope) return;
            isRestoringRef.current = true;

            const nonPersistedSet = new Set(nonPersistedFields as string[]);
            Object.entries(envelope.form).forEach(([key, value]) => {
                if (nonPersistedSet.has(key) || (domain === "post-ad" && !Object.prototype.hasOwnProperty.call(form.getValues(), key))) return;
                if (value !== undefined && value !== null) {
                    form.setValue(key as Path<TFieldValues>, value as PathValue<TFieldValues, Path<TFieldValues>>, {
                        shouldDirty: true,
                        shouldValidate: false,
                    });
                }
            });
            isRestoringRef.current = false;
        } catch {
            clearDraft();
            isRestoringRef.current = false;
        }
    }, [domain, initialDraft, enabled, storage, storageKey, form, clearDraft, nonPersistedFields]);

    // Save draft on form values change
    useEffect(() => {
        if (!enabled || typeof window === "undefined") return;

        const subscription = form.watch((formValues) => {
            if (isRestoringRef.current) return;

            const nonPersistedSet = new Set(nonPersistedFields as string[]);
            const storableValues: Record<string, unknown> = {};

            Object.entries(formValues).forEach(([key, val]) => {
                if (nonPersistedSet.has(key)) return;
                // Exclude File instances or raw file arrays
                if (val instanceof File) return;
                if (Array.isArray(val) && val.some((item) => item instanceof File)) return;
                storableValues[key] = val;
            });

            const envelope: DraftStorageEnvelope<Record<string, unknown>> = {
                version: DRAFT_VERSION,
                updatedAt: Date.now(),
                idempotencyKey,
                form: storableValues,
            };

            try {
                window[storage].setItem(storageKey, JSON.stringify(envelope));
            } catch {
                // Storage quota exceeded or blocked
            }
        });

        return () => subscription.unsubscribe();
    }, [enabled, storage, storageKey, form, idempotencyKey, nonPersistedFields]);

    const resetIdempotencyKey = useCallback(() => {
        const nextKey = generateIdempotencyKey();
        setIdempotencyKey(nextKey);
        return nextKey;
    }, []);

    return {
        idempotencyKey,
        restored: Boolean(initialDraft) && form.formState.isReady, clearDraft,
        resetIdempotencyKey,
    };
}
