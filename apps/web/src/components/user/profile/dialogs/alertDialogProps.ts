"use client";
import type { Location } from "@/lib/api/user/locations";
import type { SmartAlertFieldErrors, SmartAlertFormData } from "../types";

export type SmartAlertLocationSelection = Pick<
    Location,
    "id" | "locationId" | "name" | "display" | "city" | "coordinates"
>;

export interface CreateSmartAlertDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    formData: SmartAlertFormData;
    updateFormData: (updates: Partial<SmartAlertFormData>) => void;
    onSubmit: (location: SmartAlertLocationSelection | null) => Promise<void>;
    onCancel: () => void;
    isEditing: boolean;
    isMutating?: boolean;
    errors?: SmartAlertFieldErrors;
    globalError?: string | null;
    autoFocusCategory?: boolean;
}
