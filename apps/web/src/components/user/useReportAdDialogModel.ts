import { useState } from "react";
import { ReportReasonValue } from "@esparex/contracts";
import { submitAdReport } from "@/lib/api/user/reports";
import { buildAdReportPayload } from "@/lib/listings/adReportPayload";
import { notify } from "@/lib/feedback";
import { mapErrorToMessage } from "@/lib/errorMapper";
import { useAuth } from "@/context/AuthContext";
import { useAuthModal } from "@/context/AuthModalContext";

interface ReportAdDialogProps {
  adId: string | number;
  adTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function useReportAdDialogModel({
  adId,
  adTitle,
  open,
  onOpenChange,
}: ReportAdDialogProps) {

  const { user, isAuthResolved } = useAuth();
  const { showLogin } = useAuthModal();
  const [selectedReason, setSelectedReason] = useState<ReportReasonValue | "">("");
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [additionalInfoError, setAdditionalInfoError] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const isAuthPending = !user && !isAuthResolved;

  const resetFormState = () => {
    setSelectedReason("");
    setAdditionalInfo("");
    setReasonError(null);
    setAdditionalInfoError(null);
    setGlobalError(null);
  };

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isSubmitting) return;
    if (!nextOpen) {
      resetFormState();
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError(null);
    setReasonError(null);
    setAdditionalInfoError(null);

    if (!user) {
      const returnTo =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}${window.location.hash}`
          : "/";

      handleDialogOpenChange(false);
      showLogin(returnTo);
      return;
    }

    if (!selectedReason) {
      setReasonError("Please select a reason for reporting");
      return;
    }
    const reportPayload = buildAdReportPayload({
      adId,
      adTitle,
      reason: selectedReason,
      additionalInfo,
    });
    if (!reportPayload) {
      setGlobalError("Invalid ad identifier. Please refresh the page and try again.");
      return;
    }
    if (additionalInfo.trim().length > 500) {
      setAdditionalInfoError("Additional information must be 500 characters or less.");
      return;
    }

    setReasonError(null);
    setIsSubmitting(true);

    try {
      await submitAdReport(reportPayload);

      notify.success("Report submitted successfully. We'll review it shortly.");
      resetFormState();
      onOpenChange(false);
    } catch (error) {
      setGlobalError(mapErrorToMessage(error, "Failed to submit report. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

    return {
        adId, adTitle, open, selectedReason, setSelectedReason, additionalInfo, setAdditionalInfo,
        isSubmitting, reasonError, setReasonError, additionalInfoError, setAdditionalInfoError,
        globalError, setGlobalError, isAuthPending, handleDialogOpenChange, handleSubmit,
    };
}
