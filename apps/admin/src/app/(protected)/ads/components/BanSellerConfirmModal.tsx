"use client";

import { ConfirmationDialog } from "@esparex/ui";

export interface BanSellerConfirmModalProps {
    isOpen: boolean;
    isMutating: boolean;
    entityLabelPlural: string;
    targetSellerName?: string;
    onClose: () => void;
    onConfirm: () => void;
}

export function BanSellerConfirmModal({
    isOpen,
    isMutating,
    entityLabelPlural,
    targetSellerName,
    onClose,
    onConfirm,
}: BanSellerConfirmModalProps) {
    return (
        <ConfirmationDialog open={isOpen} destructive title="Block seller?"
            description={<><strong>{targetSellerName || "This seller"}</strong> won’t be able to post new {entityLabelPlural} or manage existing ones until an admin restores access.</>}
            confirmLabel="Block seller" pendingLabel="Blocking…"
            pending={isMutating} onCancel={onClose} onConfirm={onConfirm} />
    );
}
