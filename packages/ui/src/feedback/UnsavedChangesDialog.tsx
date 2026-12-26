"use client";

import { ConfirmationDialog } from "./ConfirmationDialog";

export interface UnsavedChangesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  onCancel?: () => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

export function UnsavedChangesDialog({
  open,
  onOpenChange,
  onConfirm,
  onCancel,
  title = "Discard Unsaved Changes?",
  description = "If you leave now, your unsaved changes will be lost.",
  confirmLabel = "Discard",
  cancelLabel = "Keep Editing",
}: UnsavedChangesDialogProps) {
  const handleCancel = () => {
    onCancel?.();
    onOpenChange(false);
  };

  const handleConfirm = () => {
    onConfirm();
    onOpenChange(false);
  };

  return (
    <ConfirmationDialog open={open} title={title} description={description} destructive
      confirmLabel={confirmLabel} cancelLabel={cancelLabel} onCancel={handleCancel} onConfirm={handleConfirm} />
  );
}
