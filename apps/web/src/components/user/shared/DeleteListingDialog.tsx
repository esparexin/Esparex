"use client";

import { LISTING_STATUS } from "@esparex/contracts";
import { ConfirmationDialog } from "@esparex/ui";

interface DeleteListingProps {
  open: boolean;
  title?: string;
  status?: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteListingDialog({ open, title, status, pending, onCancel, onConfirm }: DeleteListingProps) {
  return (
    <ConfirmationDialog open={open} destructive title="Delete this listing?"
      description={<>Buyers will no longer see <strong>{title || "this listing"}</strong>.
        {status === LISTING_STATUS.PENDING && " Your posting slot won’t be refunded."}</>}
      confirmLabel="Delete listing" pendingLabel="Deleting…" pending={pending}
      onCancel={onCancel} onConfirm={onConfirm} />
  );
}
