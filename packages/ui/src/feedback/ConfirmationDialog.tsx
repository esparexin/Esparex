"use client";

import type { ReactNode } from "react";
import { Button } from "../atoms/Button";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "./AlertDialog";

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  pending?: boolean;
  pendingLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

// The caller owns completion. Radix Action would dismiss before an async decision settles.
export function ConfirmationDialog({
  open, title, description, confirmLabel, cancelLabel = "Cancel", destructive = false,
  pending = false, pendingLabel = "Working…", onCancel, onConfirm,
}: ConfirmationDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={next => { if (!next && !pending) onCancel(); }}>
      <AlertDialogContent className="gap-5 bg-card p-5 sm:max-w-md sm:p-6">
        <AlertDialogHeader className="min-w-0 text-left [overflow-wrap:anywhere]">
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-body text-foreground-secondary">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="min-w-0">
          <AlertDialogCancel disabled={pending}>{cancelLabel}</AlertDialogCancel>
          <Button type="button" variant={destructive ? "destructive" : "primary"}
            aria-disabled={pending} aria-busy={pending} className="h-auto min-h-11 py-2 aria-disabled:opacity-60"
            onClick={() => { if (!pending) onConfirm(); }}>
            {pending ? pendingLabel : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
