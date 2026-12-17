"use client";
import type { UseFormReturn } from "react-hook-form";
import type { LoginFormValues } from "@esparex/contracts";
import type { useOtpFlow } from "@/hooks/useOtpFlow";

export interface LoginOtpStepProps {
  form: UseFormReturn<LoginFormValues>;
  flow: ReturnType<typeof useOtpFlow>;
  mobileValue: string;
  nameValue: string;
  otpValue: string;
  handleEditMobile: () => void;
  handleResend: () => void;
}
