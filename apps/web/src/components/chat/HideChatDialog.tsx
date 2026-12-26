"use client";

import { ConfirmationDialog } from "@esparex/ui";

interface HideChatDialogProps {
  open: boolean;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function HideChatDialog({ open, isSubmitting, onCancel, onConfirm }: HideChatDialogProps) {
  return (
    <ConfirmationDialog open={open} title="Archive this conversation?"
      description="This hides the conversation from your inbox. The other person can still message you."
      confirmLabel="Archive" pending={isSubmitting} pendingLabel="Archiving…"
      onConfirm={onConfirm} onCancel={onCancel} />
  );
}
