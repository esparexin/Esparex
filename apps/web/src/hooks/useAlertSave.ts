"use client";
import { useRef } from "react";
import { notify } from "@/lib/feedback";
import { SmartAlertCreateSchema, SmartAlertUpdateSchema } from "@esparex/contracts";
import type { SmartAlertFieldErrors } from "@/components/user/profile/types";
import { smartAlertFormSchema } from "@/schemas/smartAlertForm.schema";
import { toCanonicalGeoPoint, sanitizeMongoObjectId } from "@esparex/shared";
import { deriveSmartAlertName, emptySmartAlertFieldErrors } from "./smartAlertHelpers";
import { useSmartAlertEditor, type SmartAlertLocationSelection } from './useSmartAlertEditor';

export function useAlertSave(smartAlertEditorState: ReturnType<typeof useSmartAlertEditor>) {
    const {
        setIsMutating, smartAlertForm, setSmartAlertErrors, setSmartAlertGlobalError, editingAlertId,
        refreshQuota, resetAlertForm, createSmartAlertApiCall, updateSmartAlertApiCall,
    } = smartAlertEditorState;

    const saving = useRef(false);
    const showValidationErrors = (issues: readonly { path: readonly PropertyKey[]; message: string }[]) => {
        const errors = emptySmartAlertFieldErrors();
        let globalError: string | null = null;
        for (const { path, message } of issues) {
            const key = path[0] === "criteria" ? path[1] : path[0];
            const field = key === "locationId" ? "location" : key;
            if (typeof field === "string" && field !== "name" && Object.prototype.hasOwnProperty.call(errors, field)) {
                errors[field as keyof SmartAlertFieldErrors] ??= message;
            } else {
                globalError ??= message;
            }
        }
        setSmartAlertErrors(errors);
        setSmartAlertGlobalError(globalError);
        return { success: false, error: globalError || "Please correct the highlighted fields." };
    };

    const save = async (selectedLocation: SmartAlertLocationSelection | null = null): Promise<{ success: boolean; error?: string }> => {
        const parsedForm = smartAlertFormSchema.safeParse(smartAlertForm);
        if (!parsedForm.success) return showValidationErrors(parsedForm.error.issues);

        const { keywords, category, brand, model, location, locationId, radiusKm, notificationChannels } = parsedForm.data;
        const canonicalCoordinates = toCanonicalGeoPoint(selectedLocation?.coordinates);
        const canonicalLocationId = sanitizeMongoObjectId(selectedLocation?.locationId || selectedLocation?.id || locationId);
        const locationIdPayload = canonicalLocationId || undefined;
        const locationDisplay = selectedLocation?.display || selectedLocation?.name || selectedLocation?.city || location || "";

        setSmartAlertErrors(emptySmartAlertFieldErrors());
        setSmartAlertGlobalError(null);

        const computedName = smartAlertForm.name.trim() || deriveSmartAlertName({
            category,
            brand,
            model,
            keywords,
            location: locationDisplay,
            radiusKm,
        });

        const basePayload = {
            name: computedName,
            criteria: {
                minPrice: parsedForm.data.minPrice,
                maxPrice: parsedForm.data.maxPrice,
                condition: parsedForm.data.condition,
                state: parsedForm.data.state,
                keywords,
                category: category || undefined,
                brand: brand || undefined,
                model: model || undefined,
                location: locationDisplay || undefined,
                locationId: locationIdPayload || undefined,
            },
            ...(canonicalCoordinates ? { coordinates: canonicalCoordinates } : {}),
            radiusKm,
            notificationChannels: editingAlertId ? notificationChannels : Array.from(new Set(["push", ...(notificationChannels || [])])),
        };

        if (!editingAlertId && (!canonicalCoordinates || !locationDisplay)) {
            const locErrMsg = "Please select a valid location from the location search.";
            setSmartAlertErrors((prev) => ({ ...prev, location: locErrMsg }));
            return { success: false, error: locErrMsg };
        }

        const schema = editingAlertId ? SmartAlertUpdateSchema : SmartAlertCreateSchema;
        const parsedPayload = schema.safeParse(basePayload);
        if (!parsedPayload.success) return showValidationErrors(parsedPayload.error.issues);
        const result = editingAlertId
            ? await updateSmartAlertApiCall(editingAlertId, parsedPayload.data)
            : await createSmartAlertApiCall(parsedPayload.data);

        if (!result.success) {
            const error = result.error || "Unable to save smart alert. Please refresh and try again.";
            setSmartAlertGlobalError(error);
            return { success: false, error };
        }
        resetAlertForm();
        void refreshQuota();
        notify.success(editingAlertId ? "Alert updated successfully." : "Alert created successfully.");
        return { success: true };
    };

    const handleCreateAlert = async (location: SmartAlertLocationSelection | null = null) => {
        if (saving.current) return { success: false, error: "Saving alert…" };
        saving.current = true;
        setIsMutating(true);
        try {
            return await save(location);
        } finally {
            saving.current = false;
            setIsMutating(false);
        }
    };

    return { handleCreateAlert };
}
