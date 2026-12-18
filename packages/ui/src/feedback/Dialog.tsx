"use client";
import * as React from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { cn } from "../utils";
import { OVERLAY_STYLES } from "../styles/overlay";
import { DialogContent, DialogOverlay, DialogPortal } from './DialogContent';

export { type DialogContentProps } from './DialogContent';
// ── Root ────────────────────────────────────────────────────────────────────
const Dialog = RadixDialog.Root;

Dialog.displayName = "Dialog";

// ── Trigger ─────────────────────────────────────────────────────────────────
const DialogTrigger = RadixDialog.Trigger;

DialogTrigger.displayName = "DialogTrigger";

// ── Close ────────────────────────────────────────────────────────────────────
const DialogClose = RadixDialog.Close;

DialogClose.displayName = "DialogClose";

// ── Header ───────────────────────────────────────────────────────────────────
function DialogHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "mb-3 flex flex-col space-y-1.5",
        className
      )}
      {...props}
    />
  );
}

DialogHeader.displayName = "DialogHeader";

// ── Footer ───────────────────────────────────────────────────────────────────
function DialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 mt-4",
        className
      )}
      {...props}
    />
  );
}

DialogFooter.displayName = "DialogFooter";

// ── Title ────────────────────────────────────────────────────────────────────
const DialogTitle = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Title>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Title>
>(({ className, ...props }, ref) => (
  <RadixDialog.Title
    ref={ref}
    className={cn(OVERLAY_STYLES.modalTitle, "leading-snug tracking-tight", className)}
    {...props}
  />
));

DialogTitle.displayName = "DialogTitle";

// ── Description ──────────────────────────────────────────────────────────────
const DialogDescription = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Description>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Description>
>(({ className, ...props }, ref) => (
  <RadixDialog.Description
    ref={ref}
    className={cn(OVERLAY_STYLES.description, "mt-1", className)}
    {...props}
  />
));

DialogDescription.displayName = "DialogDescription";

/**
 * Dialog Z-Index Reference
 * - DialogOverlay uses Z_INDEX.dialogOverlay (300)
 * - DialogContent uses Z_INDEX.dialogContent (301)
 * See /src/lib/zIndexConfig.ts for centralized z-index management
 */
export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
