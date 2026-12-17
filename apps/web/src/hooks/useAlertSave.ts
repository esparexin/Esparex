"use client";
import { notify } from "@/lib/feedback";
import { SmartAlertCreateSchema, SmartAlertUpdateSchema, type SmartAlertCreatePayload } from "@esparex/contracts";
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

    const handleCreateAlert = async (selectedLocation: SmartAlertLocationSelection | null = null): Promise<{ success: boolean; error?: string }> => {
        setIsMutating(true);
        const parsedForm = smartAlertFormSchema.safeParse(smartAlertForm);
        if (!parsedForm.success) {
            const nextErrors = emptySmartAlertFieldErrors();
            let nextGlobalError: string | null = null;
            for (const issue of parsedForm.error.issues) {
                const field = issue.path[0] as keyof SmartAlertFieldErrors;
                if (field in nextErrors) nextErrors[field] = issue.message;
                else if (!nextGlobalError) nextGlobalError = issue.message;
            }
            setSmartAlertErrors(nextErrors);
            const globalErrMsg = nextGlobalError || "Please correct the highlighted fields.";
            setSmartAlertGlobalError(globalErrMsg);
            setIsMutating(false);
            return { success: false, error: globalErrMsg };
        }

        const { keywords, category, brand, model, location, locationId, radiusKm, notificationChannels } = parsedForm.data;
        const canonicalCoordinates = toCanonicalGeoPoint(selectedLocation?.coordinates);
        const canonicalLocationId = sanitizeMongoObjectId(selectedLocation?.locationId || selectedLocation?.id || locationId);
        const locationIdPayload = canonicalLocationId || undefined;
        const locationDisplay = selectedLocation?.display || selectedLocation?.name || selectedLocation?.city || location || "";

        setSmartAlertErrors(emptySmartAlertFieldErrors());
        setSmartAlertGlobalError(null);

        const computedName = deriveSmartAlertName({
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
                keywords,
                category: category || undefined,
                brand: brand || undefined,
                model: model || undefined,
                location: locationDisplay || undefined,
                locationId: locationIdPayload || undefined,
            },
            ...(canonicalCoordinates ? { coordinates: canonicalCoordinates } : {}),
            radiusKm,
            frequency: "instant" as const,
            notificationChannels: Array.from(new Set(["push", ...(notificationChannels || [])])),
        };

        if (!editingAlertId && (!canonicalCoordinates || !locationDisplay)) {
            const locErrMsg = "Please select a valid location from the location search.";
            setSmartAlertErrors((prev) => ({ ...prev, location: locErrMsg }));
            setIsMutating(false);
            return { success: false, error: locErrMsg };
        }

        const parsedPayload = editingAlertId ? SmartAlertUpdateSchema.safeParse(basePayload) : SmartAlertCreateSchema.safeParse(basePayload);

        if (!parsedPayload.success) {
            const nextErrors = emptySmartAlertFieldErrors();
            let nextGlobalError: string | null = null;
            for (const issue of parsedPayload.error.issues) {
                const [root, nested] = issue.path;
                const field = (nested === "locationId" ? "location" : (nested || root)) as keyof SmartAlertFieldErrors;
                if (field in nextErrors) nextErrors[field] = issue.message;
                else if (!nextGlobalError) nextGlobalError = issue.message;
            }
            setSmartAlertErrors(nextErrors);
            const globalErrMsg = nextGlobalError || "Please check alert details and try again.";
            setSmartAlertGlobalError(globalErrMsg);
            setIsMutating(false);
            return { success: false, error: globalErrMsg };
        }

        const requestPayload = parsedPayload.data as SmartAlertCreatePayload;
        const result = editingAlertId
            ? await updateSmartAlertApiCall(editingAlertId, requestPayload)
            : await createSmartAlertApiCall(requestPayload);

        if (result.success) {
            resetAlertForm();
            void refreshQuota();
            notify.success(editingAlertId ? "Alert updated successfully." : "Alert created successfully.");
            setIsMutating(false);
            return { success: true };
        } else {
            const resultErrMsg = result.error || "Unable to save smart alert. Please refresh and try again.";
            setSmartAlertGlobalError(resultErrMsg);
            setIsMutating(false);
            return { success: false, error: resultErrMsg };
        }
    };

    return { handleCreateAlert };
}
