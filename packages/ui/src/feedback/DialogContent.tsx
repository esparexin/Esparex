"use client";
import * as React from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "../utils";
import { zIndexStyle } from "../tokens/zIndex";
import { useDialogFocusRestore } from "./useDialogFocusRestore";
import { sheetKeyboardOffset } from "./Sheet";
// ── Portal ───────────────────────────────────────────────────────────────────
export const DialogPortal = RadixDialog.Portal;

DialogPortal.displayName = "DialogPortal";

// ── Overlay ──────────────────────────────────────────────────────────────────
export const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Overlay>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Overlay>
>(({ className, ...props }, ref) => (
  <RadixDialog.Overlay
    ref={ref}
    style={zIndexStyle("dialogOverlay")}
    className={cn(
      // Radix injects data-[state] so we can animate in/out with tailwindcss-animate
      "fixed inset-0 bg-black/40 backdrop-blur-md",
      "data-[state=open]:animate-in data-[state=closed]:animate-out",
      "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
));

DialogOverlay.displayName = "DialogOverlay";

// ── Content ──────────────────────────────────────────────────────────────────
export type DialogContentProps = React.ComponentPropsWithoutRef<typeof RadixDialog.Content> & {
  /** When true, hides the default close (×) button in the top-right corner. */
  hideClose?: boolean;
  /** Layout positioning variant: 'centered' (default), 'bottomSheet', 'mobileSafe', or 'fullscreen'. */
  variant?: "centered" | "bottomSheet" | "mobileSafe" | "fullscreen";
  /** Padding scale for DialogContent: 'default' (p-5 for centered), 'none' (p-0), or 'compact' (p-3 sm:p-4). */
  padding?: "default" | "none" | "compact";
  /** Custom z-index for the background overlay backdrop. */
  overlayZIndex?: number;
  /** Custom class names for the background overlay backdrop. */
  overlayClassName?: string;
};

export const DialogContent = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Content>,
  DialogContentProps
>(({ className, children, hideClose = false, variant, padding = "default", overlayZIndex, overlayClassName, onOpenAutoFocus, onCloseAutoFocus, ...props }, ref) => {
  const activeVariant = variant ?? "centered";
  const { handleOpenAutoFocus, handleCloseAutoFocus } = useDialogFocusRestore();

  const getPaddingClass = () => {
    if (padding === "none") return "p-0";
    if (padding === "compact") return "p-3 sm:p-4";
    if (activeVariant === "centered") return "p-5";
    return "";
  };

  /**
   * TRANSFORM SAFETY RULE (MANDATORY):
   * Every DialogContent variant must completely own its positioning contract.
   * A variant specifying layout coordinates (top, left, bottom, right) MUST explicitly specify
   * its transform state (translate-x, translate-y) to prevent inherited transform state leakage.
   */
  const getVariantStyles = () => {
    switch (activeVariant) {
      case "fullscreen":
        return [
          "fixed inset-0 w-full h-[var(--visual-viewport-height,100dvh)] max-w-none max-h-none translate-x-0 translate-y-0 rounded-none border-none bg-background p-0 flex flex-col overflow-hidden shadow-none",
          "duration-200",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        ];
      case "bottomSheet":
        return [
          sheetKeyboardOffset, "fixed left-0 right-0 top-auto translate-x-0 translate-y-0 transition-[bottom] duration-200 ease-out w-full max-w-none h-auto max-h-[min(92dvh,calc(var(--visual-viewport-height,100dvh)-1rem))] rounded-t-2xl border-none p-0 bg-background flex flex-col overflow-hidden shadow-2xl",
          "sm:fixed sm:left-[50%] sm:top-[50%] sm:bottom-auto sm:right-auto sm:translate-x-[-50%] sm:translate-y-[-50%]",
          "sm:w-full sm:max-w-md md:max-w-[540px] sm:h-auto sm:max-h-[calc(var(--visual-viewport-height,100dvh)-3rem)]",
          "sm:rounded-2xl sm:shadow-2xl sm:shadow-black/15 sm:border sm:border-border",
          "duration-200",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
          "data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
          "sm:data-[state=closed]:slide-out-to-left-1/2 sm:data-[state=closed]:slide-out-to-top-[48%] sm:data-[state=open]:slide-in-from-left-1/2 sm:data-[state=open]:slide-in-from-top-[48%]",
          "sm:data-[state=closed]:zoom-out-95 sm:data-[state=open]:zoom-in-95",
        ];
      case "mobileSafe":
        return [
          "fixed left-[50%] top-[max(1rem,env(safe-area-inset-top))] bottom-auto right-auto w-[calc(100vw-2rem)] max-w-lg outline-none -translate-x-1/2 translate-y-0 sm:top-[50%] sm:-translate-y-1/2",
          "flex h-full max-h-[min(100%,calc(var(--visual-viewport-height,100dvh)-max(1.5rem,calc(env(safe-area-inset-top)+env(safe-area-inset-bottom)))))] flex-col overflow-hidden overscroll-contain rounded-2xl bg-background shadow-lg",
          getPaddingClass(),
          "duration-200",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
          "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
          "sm:data-[state=closed]:slide-out-to-left-1/2 sm:data-[state=closed]:slide-out-to-top-[48%] sm:data-[state=open]:slide-in-from-left-1/2 sm:data-[state=open]:slide-in-from-top-[48%]",
        ];
      case "centered":
      default:
        return [
          "fixed left-[50%] top-[max(1rem,env(safe-area-inset-top))] sm:top-[50%] bottom-auto right-auto translate-x-[-50%] translate-y-0 sm:translate-y-[-50%] w-[calc(100%-2rem)] max-w-lg mx-auto",
          "bg-background rounded-2xl shadow-xl max-h-[min(100%,calc(var(--visual-viewport-height,100dvh)-max(1.5rem,calc(env(safe-area-inset-top)+env(safe-area-inset-bottom)))))] overflow-y-auto overscroll-contain border border-border",
          getPaddingClass(),
          "duration-200",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
          "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
          "data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%]",
        ];
    }
  };

  return (
    <DialogPortal>
      <DialogOverlay style={zIndexStyle("dialogOverlay", overlayZIndex)} className={overlayClassName} />
      <RadixDialog.Content
        ref={ref}
        aria-describedby={props["aria-describedby"] ?? undefined}
        style={zIndexStyle("dialogContent")}
        className={cn(getVariantStyles(), className)}
        onOpenAutoFocus={(e) => handleOpenAutoFocus(e, onOpenAutoFocus)}
        onCloseAutoFocus={(e) => handleCloseAutoFocus(e, onCloseAutoFocus)}
        {...props}
      >
      {children}
      {!hideClose && (
        <RadixDialog.Close
          className={cn(
            "absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-sm opacity-70 ring-offset-background", // 44px target (F-T1)
            "transition-opacity hover:opacity-100",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:pointer-events-none",
            "data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
          )}
          aria-label="Close dialog"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </RadixDialog.Close>
      )}
    </RadixDialog.Content>
  </DialogPortal>
  );
});

DialogContent.displayName = "DialogContent";
