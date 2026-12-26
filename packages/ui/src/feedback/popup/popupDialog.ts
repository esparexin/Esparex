"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, TriangleAlert, type LucideIcon } from "lucide-react";

import type { PopupAction, PopupState, PopupType } from "@esparex/shared";

export type RenderablePopup = PopupState & { count?: number };

export type PopupStyleConfig = {
  icon: LucideIcon;
  titleClass: string;
  cardClass: string;
  iconWrapClass: string;
  buttonClass: string;
};

export const popupTypeConfig: Record<PopupType, PopupStyleConfig> = {
  error: {
    icon: AlertTriangle,
    titleClass: "text-foreground font-bold",
    cardClass: "border-border bg-card text-foreground",
    iconWrapClass: "bg-destructive/10 text-destructive border border-destructive/20",
    buttonClass: "bg-destructive hover:bg-destructive/90 text-destructive-foreground",
  },
  warning: {
    icon: TriangleAlert,
    titleClass: "text-foreground font-bold",
    cardClass: "border-border bg-card text-foreground",
    iconWrapClass: "bg-warning/10 text-warning border border-warning/20",
    buttonClass: "bg-primary hover:bg-primary/90 text-primary-foreground",
  },
  info: {
    icon: Info,
    titleClass: "text-foreground font-bold",
    cardClass: "border-border bg-card text-foreground",
    iconWrapClass: "bg-primary/10 text-primary border border-primary/20",
    buttonClass: "bg-primary hover:bg-primary/90 text-primary-foreground",
  },
  success: {
    icon: CheckCircle2,
    titleClass: "text-foreground font-bold",
    cardClass: "border-border bg-card text-foreground",
    iconWrapClass: "bg-success/10 text-success border border-success/20",
    buttonClass: "bg-primary hover:bg-primary/90 text-primary-foreground",
  },
  confirm: {
    icon: AlertTriangle,
    titleClass: "text-foreground font-bold",
    cardClass: "border-border bg-card text-foreground",
    iconWrapClass: "bg-muted text-foreground-secondary border border-border",
    buttonClass: "bg-primary hover:bg-primary/90 text-primary-foreground",
  },
};

export function usePopupDialogState(
  popup: RenderablePopup | null,
  onClose: () => void
) {
  const active = popup?.open ? popup : null;

  const routine = !!active && (active.type === "success" || active.type === "info")
    && !active.actions?.length && !active.retryAfter;
  const [paused, setPaused] = useState(false);
  const close = useEffectEvent(onClose);
  const duration = active?.duration;
  useEffect(() => {
    if (!routine || paused) return;
    const timeout = duration && duration > 0 && Number.isFinite(duration) ? duration : 4000;
    const timer = setTimeout(() => close(), timeout);
    return () => clearTimeout(timer);
  }, [active?.id, duration, paused, routine]);

  const [countdown, setCountdown] = useState<number | null>(null);
  useEffect(() => {
    const seconds = active?.retryAfter;
    if (!seconds || seconds <= 0) return;
    const deadline = Date.now() + seconds * 1000;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setCountdown(remaining);
      if (!remaining) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [active?.id, active?.retryAfter]);

  const actions: PopupAction[] = active?.actions && active.actions.length > 0
    ? active.actions
    : active?.type === "confirm"
      ? [
        { label: "Confirm" },
        { label: "Cancel" },
      ]
      : [];

  return {
    active,
    actions,
    countdown: countdown ?? active?.retryAfter ?? null,
    routine,
    setPaused,
  };
}
