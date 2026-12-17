import { type DeleteAccountDialogProps } from './deleteAccountDialogSupport';

export function useDeletionForm({
    open,
    onOpenChange,
    deleteConfirmText,
    setDeleteConfirmText,
    deleteReason,
    setDeleteReason,
    deleteFeedback,
    setDeleteFeedback,
    onDelete,
    isDeleting = false,
    deleteAccountErrors,
    deleteAccountGlobalError,
}: DeleteAccountDialogProps) {

    // Controls are locked while the API call is in flight
    const isLocked = isDeleting;

    return {
        open, onOpenChange, deleteConfirmText, setDeleteConfirmText, deleteReason, setDeleteReason,
        deleteFeedback, setDeleteFeedback, onDelete, isDeleting, deleteAccountErrors,
        deleteAccountGlobalError, isLocked,
    };
}
