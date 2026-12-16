"use client";
import { useState, useId, type ReactNode } from "react";
import { mapErrorToMessage } from "@/lib/mapErrorToMessage";
import type { LucideIcon } from "@esparex/ui";

interface BusinessReasonModalProps {
  businessName: string;
  title: string;
  description: ReactNode;
  notice: ReactNode;
  label: string;
  placeholder: string;
  requiredMessage: string;
  submitLabel: string;
  submittingLabel: string;
  failureMessage: string;
  icon: LucideIcon;
  tone: "danger" | "warning";
  rows?: number;
  minLength?: number;
  minLengthMessage?: string;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}

const toneStyles = {
  danger: {
    header: "bg-destructive/10",
    iconWrap: "bg-destructive/20 text-destructive",
    notice: "bg-warning/10 border-warning/20 text-warning-dark",
    field: "focus-visible:ring-2 focus-visible:ring-destructive/40 focus-visible:border-destructive",
    action: "destructive" as const,
  },
  warning: {
    header: "bg-warning/10",
    iconWrap: "bg-warning/20 text-warning",
    notice: "bg-warning/10 border-warning/20 text-warning-dark",
    field: "focus-visible:ring-2 focus-visible:ring-warning/40 focus-visible:border-warning",
    action: "primary" as const,
  },
} as const;

export function useBusinessReasonModalModel({
  businessName,
  title,
  description,
  notice,
  label,
  placeholder,
  requiredMessage,
  submitLabel,
  submittingLabel,
  failureMessage,
  icon: Icon,
  tone,
  rows = 3,
  minLength,
  minLengthMessage,
  onClose,
  onConfirm,
}: BusinessReasonModalProps) {

  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputId = useId();
  const errorId = useId();

  const styles = toneStyles[tone];

  const handleSubmit = async () => {
    const trimmed = reason.trim();
    if (!trimmed) {
      setError(requiredMessage);
      return;
    }

    if (minLength && trimmed.length < minLength) {
      setError(minLengthMessage || `Please provide at least ${minLength} characters.`);
      return;
    }

    setLoading(true);
    setError("");

    try {
      await onConfirm(trimmed);
      onClose();
    } catch (err) {
      setError(mapErrorToMessage(err, failureMessage));
    } finally {
      setLoading(false);
    }
  };

    return {
        businessName, title, description, notice, label, placeholder, submitLabel, submittingLabel,
        Icon, rows, minLength, onClose, reason, setReason, loading, error, setError, inputId, errorId,
        styles, handleSubmit,
    };
}
