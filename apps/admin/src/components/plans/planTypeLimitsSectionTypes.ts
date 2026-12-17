"use client";
import type { UseFormRegister, FieldErrors, UseFormSetValue } from "react-hook-form";
import type { PlanFormValues } from "./planForm.schema";

export interface PlanTypeLimitsSectionProps {
  formType: PlanFormValues["type"];
  register: UseFormRegister<PlanFormValues>;
  errors: FieldErrors<PlanFormValues>;
  setValue: UseFormSetValue<PlanFormValues>;
  notificationChannels: string[];
  inputCls: string;
  labelCls: string;
}
