"use client";
import type { UseFormReturn } from "react-hook-form";
import { useOtpFlow } from "@/hooks/useOtpFlow";
import { type LoginFormValues } from "@esparex/contracts";

export interface LoginMobileStepProps {
  form: UseFormReturn<LoginFormValues>;
  flow: ReturnType<typeof useOtpFlow>;
  isValidMobile: boolean;
  mobileValue: string;
}
