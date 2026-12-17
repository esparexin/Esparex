"use client";

import { useRef, useCallback } from "react";
import { Button, Sheet, SheetContent, SheetTitle, SheetDescription, SheetClose, X, ArrowLeft } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { LoginFlow } from "@/components/auth/LoginFlow";

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  callbackUrl?: string | null;
}

export function AuthModal({ open, onOpenChange, callbackUrl }: AuthModalProps) {
  const backActionRef = useRef<(() => void) | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    onOpenChange(nextOpen);
  }, [onOpenChange]);

  const handleBack = useCallback(() => {
    if (backActionRef.current) backActionRef.current();
    else handleOpenChange(false);
  }, [handleOpenChange]);

  const registerBackAction = useCallback((action: (() => void) | null) => {
    backActionRef.current = action;
  }, []);

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        aria-modal="true"
        side="none"
        hideClose
        onOpenAutoFocus={(e) => {
          const phoneInput = contentRef.current?.querySelector<HTMLInputElement>('input[name="mobile"]');
          if (!phoneInput) return;
          e.preventDefault();
          phoneInput.focus({ preventScroll: true });
        }}
        className={cn(
          // Mobile: full-viewport opaque modal surface eliminating background bleed and keyboard gaps.
          "top-0 left-0 right-0 w-full max-w-none border-none rounded-none bg-card shadow-2xl flex flex-col overflow-hidden h-full bottom-0",
          "sm:inset-0 sm:m-auto sm:w-full sm:max-w-sm sm:h-fit sm:[--auth-available-height:calc(var(--visual-viewport-height,100dvh)-3rem)] sm:min-h-[min(480px,var(--auth-available-height))] sm:max-h-[var(--auth-available-height)] sm:p-6 sm:pb-6 sm:rounded-2xl sm:border sm:border-border/80 sm:shadow-2xl"
        )}
      >
        <SheetTitle className="sr-only">Authentication</SheetTitle>
        <SheetDescription className="sr-only">Sign in or create an account.</SheetDescription>

        <div ref={contentRef} className="w-full h-[var(--visual-viewport-height,100dvh)] max-h-full flex flex-col translate-y-[var(--visual-viewport-offset-top,0px)] sm:translate-y-0 p-4 pt-[max(1rem,env(safe-area-inset-top))] [[data-keyboard-open=true]_&]:pt-2 pb-0 sm:p-0 sm:h-auto sm:max-h-none sm:contents">
          {/* Top Navigation Bar: Clear and Consistent Back and Close buttons */}
          <div className="flex items-center justify-between w-full shrink-0 mb-2 sm:mb-4 touch-none select-none [[data-keyboard-open=true]_&]:mb-1">
            <Button
              type="button"
              variant="secondary"
              size="icon"
              onClick={handleBack}
              className="rounded-full"
              aria-label="Back"
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
            </Button>

            <Button asChild variant="secondary" size="icon" className="rounded-full">
              <SheetClose aria-label="Close">
                <X className="size-5" aria-hidden="true" />
              </SheetClose>
            </Button>
          </div>

          <div className="flex-1 min-h-0 flex flex-col overflow-y-auto overscroll-contain touch-pan-y pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-0 -mx-4 px-4 sm:-mx-6 sm:px-6">
            <LoginFlow
              callbackUrl={callbackUrl}
              onClose={() => handleOpenChange(false)}
              onBack={() => handleOpenChange(false)}
              onRegisterBackAction={registerBackAction}
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
