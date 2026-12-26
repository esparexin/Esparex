"use client";

import { ConfirmationDialog } from "@esparex/ui";

export function RemovePhotoConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <ConfirmationDialog open={open} destructive title="Remove this photo?"
      description="This photo will be removed from the listing. This cannot be undone."
      confirmLabel="Remove" onCancel={() => onOpenChange(false)}
      onConfirm={() => {
        onConfirm();
        onOpenChange(false);
      }} />
  );
}
