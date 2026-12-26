"use client";

import { ConfirmationDialog } from "@esparex/ui";

interface BlockChatDialogProps {
  open: boolean;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function BlockChatDialog({ open, isSubmitting, onCancel, onConfirm }: BlockChatDialogProps) {
  return (
    <ConfirmationDialog open={open} title="Block this user?" destructive
      description="This chat will become read-only. You won’t receive any more messages from this user."
      confirmLabel="Block" pending={isSubmitting} pendingLabel="Blocking…"
      onConfirm={onConfirm} onCancel={onCancel} />
  );
}
