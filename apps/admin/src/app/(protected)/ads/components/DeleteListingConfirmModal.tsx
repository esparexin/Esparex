"use client";

import { ConfirmationDialog } from "@esparex/ui";

export interface DeleteListingConfirmModalProps {
    isOpen: boolean;
    isMutating: boolean;
    entityLabel: string;
    entityLabelPlural: string;
    targetIds: string[];
    displayTitle?: string;
    onClose: () => void;
    onConfirm: () => void;
}

export function DeleteListingConfirmModal({
    isOpen,
    isMutating,
    entityLabel,
    entityLabelPlural,
    targetIds,
    displayTitle,
    onClose,
    onConfirm,
}: DeleteListingConfirmModalProps) {
    const single = targetIds.length === 1;
    const subject = single ? displayTitle || "this " + entityLabel : targetIds.length + " selected " + entityLabelPlural;
    return (
        <ConfirmationDialog open={isOpen} destructive title={single ? "Delete listing?" : "Delete selected listings?"}
            description={<>Buyers will no longer see <strong>{subject}</strong>. This action cannot be undone.</>}
            confirmLabel={single ? "Delete listing" : "Delete selected"} pendingLabel="Deleting…"
            pending={isMutating} onCancel={onClose} onConfirm={onConfirm} />
    );
}
