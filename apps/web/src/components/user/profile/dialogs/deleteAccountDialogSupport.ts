import type { DeleteAccountFieldErrors, DeleteAccountReason } from "../types";

export const DELETE_REASON_LABELS: Record<DeleteAccountReason, string> = {
    not_useful: "Not useful for me",
    privacy_concerns: "Privacy concerns",
    too_many_emails: "Too many notifications",
    found_alternative: "Found an alternative",
    other: "Other",
};

export interface DeleteAccountDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    deleteConfirmText: string;
    setDeleteConfirmText: (text: string) => void;
    deleteReason: DeleteAccountReason;
    setDeleteReason: (reason: DeleteAccountReason) => void;
    deleteFeedback: string;
    setDeleteFeedback: (feedback: string) => void;
    onDelete: () => void;
    isDeleting?: boolean;
    deleteAccountErrors?: DeleteAccountFieldErrors;
    deleteAccountGlobalError?: string | null;
}
