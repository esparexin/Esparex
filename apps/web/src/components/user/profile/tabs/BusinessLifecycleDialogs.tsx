"use client";

import { ConfirmationDialog } from "@esparex/ui";

export interface BusinessLifecycleDialogsProps {
    showDeactivateDialog: boolean;
    setShowDeactivateDialog: (open: boolean) => void;
    isDeactivating: boolean;
    onConfirmDeactivate: () => void;
    showCloseDialog: boolean;
    setShowCloseDialog: (open: boolean) => void;
    isClosing: boolean;
    onConfirmClose: () => void;
}

export function BusinessLifecycleDialogs({
    showDeactivateDialog,
    setShowDeactivateDialog,
    isDeactivating,
    onConfirmDeactivate,
    showCloseDialog,
    setShowCloseDialog,
    isClosing,
    onConfirmClose,
}: BusinessLifecycleDialogsProps) {
    return (
        <>
            <ConfirmationDialog open={showDeactivateDialog} title="Deactivate business?"
                description="Your listings and services will be hidden until you reactivate your business."
                confirmLabel="Deactivate" pendingLabel="Deactivating…" pending={isDeactivating}
                onCancel={() => setShowDeactivateDialog(false)} onConfirm={onConfirmDeactivate} />
            <ConfirmationDialog open={showCloseDialog} destructive title="Close business permanently?"
                description="Your account will lose its business role. This action cannot be undone."
                confirmLabel="Close business" pendingLabel="Closing…" pending={isClosing}
                onCancel={() => setShowCloseDialog(false)} onConfirm={onConfirmClose} />
        </>
    );
}
