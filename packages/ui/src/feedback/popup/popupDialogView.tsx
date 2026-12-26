"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { useDialogFocusRestore } from "../useDialogFocusRestore";
import { Button } from "../../atoms/Button";
import { X } from "lucide-react";

import { popupTypeConfig, type RenderablePopup, usePopupDialogState } from "./popupDialog";
import { zIndexStyle } from "../../tokens/zIndex";

function joinClasses(...classes: (string | undefined | false | null)[]) {
  return classes.filter(Boolean).join(" ");
}

export function PopupDialogView({
  popup,
  onClose,
}: {
  popup: RenderablePopup | null;
  onClose: () => void;
}) {
  return popup?.open ? <PopupContent key={popup.id} popup={popup} onClose={onClose} /> : null;
}

function PopupContent({ popup, onClose }: { popup: RenderablePopup; onClose: () => void }) {
  const { active, actions, countdown, routine, setPaused } = usePopupDialogState(popup, onClose);
  const { handleOpenAutoFocus, handleCloseAutoFocus } = useDialogFocusRestore();

  if (!active) return null;

  const config = popupTypeConfig[active.type];
  const Icon = config.icon;
  const showActions = actions.length > 0;
  const titleMatchesMessage =
    active.title.trim().toLowerCase() === active.message.trim().toLowerCase();

  if (routine) {
    const showTitle = !titleMatchesMessage && active.title.toLowerCase() !== active.type;
    return (
      <RadixDialog.Root open>
        <RadixDialog.Portal>
          <div style={zIndexStyle("popupContent")}
            className="fixed inset-x-4 top-[max(1rem,env(safe-area-inset-top))] mx-auto flex max-h-[40dvh] max-w-sm items-start gap-3 overflow-y-auto rounded-2xl border border-border bg-card py-2 pl-4 pr-2 text-foreground shadow-xl sm:left-auto sm:right-6 sm:w-full"
            onMouseEnter={() => setPaused(true)} onMouseLeave={e => setPaused(e.currentTarget.contains(document.activeElement))}
            onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
            <Icon aria-hidden="true" className={joinClasses("mt-3 size-5 shrink-0",
              active.type === "success" ? "text-success-dark dark:text-success" : "text-primary")} />
            <div role="status" aria-atomic="true" className="my-auto min-w-0 flex-1 py-2 text-body [overflow-wrap:anywhere]">
              {showTitle && <strong className="block">{active.title}</strong>}
              {active.message}{active.count && active.count > 1 ? ` (×${active.count})` : ""}
            </div>
            <Button type="button" variant="ghost" size="icon" className="shrink-0" aria-label="Dismiss notification" onClick={onClose}>
              <X aria-hidden="true" className="size-4" />
            </Button>
          </div>
        </RadixDialog.Portal>
      </RadixDialog.Root>
    );
  }

  return (
    <RadixDialog.Root
      open={active.open}
      onOpenChange={(open) => !open && onClose()}
      modal={true}
    >
      <RadixDialog.Portal>
        <RadixDialog.Overlay style={zIndexStyle("popupOverlay")} className="fixed inset-0 bg-black/40 backdrop-blur-[2px] motion-reduce:animate-none animate-in fade-in duration-200" />
        <RadixDialog.Content
          style={zIndexStyle("popupContent")}
          className={joinClasses(
            "fixed left-1/2 top-[calc(var(--visual-viewport-offset-top,0px)+var(--visual-viewport-height,100dvh)/2)] -translate-x-1/2 -translate-y-1/2 w-[calc(100vw-2rem)] max-w-md rounded-2xl border p-5 sm:p-6 shadow-2xl motion-reduce:animate-none animate-in zoom-in-95 fade-in duration-200 outline-none",
            // F-A2: bound to the visual viewport (keyboard-aware) with an
            // internal scroll region — the previous overflow-hidden with no
            // max-height clipped action buttons irretrievably on short
            // viewports. Safe-area bottom padding for home-indicator devices.
            "max-h-[min(100%,calc(var(--visual-viewport-height,100dvh)-max(1.5rem,calc(env(safe-area-inset-top)+env(safe-area-inset-bottom)))))]",
            "overflow-y-auto overscroll-contain",
            "pb-[max(1.25rem,env(safe-area-inset-bottom))]",
            config.cardClass
          )}
          onOpenAutoFocus={event => handleOpenAutoFocus(event)}
          onCloseAutoFocus={event => handleCloseAutoFocus(event)}
          onInteractOutside={event => event.preventDefault()}
        >
          <div className="flex items-start gap-3 [overflow-wrap:anywhere]">
            <div
              className={joinClasses(
                "mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                config.iconWrapClass
              )}
            >
              <Icon className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <RadixDialog.Title className={joinClasses("text-body-lg font-bold leading-tight", config.titleClass)}>
                {active.title}
                {active.count && active.count > 1 ? ` (x${active.count})` : ""}
              </RadixDialog.Title>
              {!titleMatchesMessage ? (
                <RadixDialog.Description className="mt-1.5 text-body text-foreground-secondary leading-relaxed">
                  {active.message}
                </RadixDialog.Description>
              ) : null}
              {countdown !== null && countdown > 0 ? (
                <p className="mt-2 text-caption font-medium text-foreground-subtle">You may retry in {countdown}s</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              // F-T1: 44px touch target (was h-8 w-8 = 32px)
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-foreground-subtle transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row-reverse sm:flex-wrap">
            {showActions ? actions.map((action, index) => {
              const throttled = action.isRetry && countdown !== null && countdown > 0;
              return (
                <Button key={action.label} type="button" disabled={throttled}
                  variant={index === 0 ? "primary" : "outline"}
                  className={joinClasses("h-auto min-h-11 [overflow-wrap:anywhere]", index === 0 && config.buttonClass)}
                  onClick={() => {
                    onClose();
                    action.action?.();
                  }}>
                  {throttled ? `Retry in ${countdown}s` : action.label}
                </Button>
              );
            }) : <Button type="button" onClick={onClose}>Got it</Button>}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
