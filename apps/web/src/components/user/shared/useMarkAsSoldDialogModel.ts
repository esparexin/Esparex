"use client";
import { useState, useCallback } from "react";
import { notify } from "@/lib/feedback";
import logger from "@/lib/logger";

export type SoldReason = "sold_on_platform" | "sold_outside" | "no_longer_available";

export interface MarkAsSoldDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  adTitle?: string;
  description?: string;
  inputName?: string;
  selectedReason?: SoldReason | null;
  onReasonChange?: (reason: SoldReason) => void;
  onConfirm?: () => void | Promise<void>;
  onSoldConfirm?: (platform: string) => Promise<boolean>;
  isSubmitting?: boolean;
}

export function useMarkAsSoldDialogModel({
  open,
  onOpenChange,
  adTitle,
  description = "Congratulations on your sale! Please let us know where you sold this item.",
  selectedReason: controlledReason,
  onReasonChange: setControlledReason,
  onConfirm,
  onSoldConfirm,
  isSubmitting: controlledSubmitting = false,
}: MarkAsSoldDialogProps) {

  const [internalReason, setInternalReason] = useState<SoldReason | "">("");
  const [internalSubmitting, setInternalSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeReason = controlledReason !== undefined ? controlledReason : internalReason;
  const isSubmitting = controlledSubmitting || internalSubmitting;

  const handleReasonChange = useCallback(
    (val: string) => {
      setError(null);
      const reason = val as SoldReason;
      if (setControlledReason) {
        setControlledReason(reason);
      } else {
        setInternalReason(reason);
      }
    },
    [setControlledReason]
  );

  const handleSubmit = async () => {
    if (!activeReason) {
      setError("Please select where the item was sold");
      return;
    }

    setError(null);
    setInternalSubmitting(true);
    try {
      if (onSoldConfirm) {
        const success = await onSoldConfirm(activeReason);
        if (success) {
          onOpenChange(false);
          const platformText =
            activeReason === "sold_on_platform"
              ? "Esparex"
              : activeReason === "sold_outside"
                ? "another platform"
                : "offline";
          notify.success(`Ad marked as sold on ${platformText}!`, {
            description: "Your ad has been marked as sold and is now inactive.",
          });
        }
      } else if (onConfirm) {
        await onConfirm();
        onOpenChange(false);
      }
    } catch (err) {
      logger.error("Sold confirmation error:", err);
      setError("Failed to mark ad as sold. Please try again.");
    } finally {
      setInternalSubmitting(false);
    }
  };

    return {
        open, onOpenChange, adTitle, description, error, activeReason, isSubmitting, handleReasonChange,
        handleSubmit,
    };
}
