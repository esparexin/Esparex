"use client";
import { liveFieldValidation } from "@esparex/ui";
import { useEffect } from "react";
import { useForm, useWatch, type SubmitErrorHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createPlan, updatePlan } from "@/lib/api/plans";
import { AdminApiError } from "@/lib/api/adminClient";
import { showAdminPopup } from "@/lib/popup/popupEvents";
import type { Plan } from "@esparex/contracts";
import { planFormSchema, type PlanFormValues } from "./planForm.schema";
import { FIELD_LABELS, DEFAULT_FORM, planToForm, formToPayload } from "./PlanFormHelpers";

export interface PlanFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  editPlan?: Plan | null;
}

export function usePlanEditor({ open, onClose, onSaved, editPlan }: PlanFormModalProps) {

  const isEdit = Boolean(editPlan);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    setFocus,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PlanFormValues>({
    ...liveFieldValidation,
    resolver: zodResolver(planFormSchema),
    defaultValues: DEFAULT_FORM,
  });

  const formType = useWatch({ control, name: "type" }) as PlanFormValues["type"];
  const isDefault = useWatch({ control, name: "isDefault" }) as PlanFormValues["isDefault"];
  const notificationChannels = (useWatch({ control, name: "notificationChannels" }) as PlanFormValues["notificationChannels"] | undefined) || [];

  useEffect(() => {
    if (open) {
      reset(editPlan ? planToForm(editPlan) : DEFAULT_FORM);
    }
  }, [open, editPlan, reset]);

  const onValidSubmit = async (data: PlanFormValues) => {
    try {
      const payload = formToPayload(data);
      if (isEdit && editPlan) {
        await updatePlan(editPlan.id, payload);
      } else {
        await createPlan(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof AdminApiError) {
        setError("root", {
          type: "manual",
          message: err.message || "Unable to save plan due to a business rule violation.",
        });
        return;
      }
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      showAdminPopup({
        type: "error",
        title: "System Error",
        message: msg,
      });
    }
  };

  const onInvalidSubmit: SubmitErrorHandler<PlanFormValues> = (fieldErrors) => {
    const errorKeys = Object.keys(fieldErrors) as (keyof PlanFormValues)[];
    if (errorKeys.length > 0) {
      const firstField = errorKeys[0];
      if (firstField) setFocus(firstField);
    }
  };

  const inputCls = "w-full rounded-lg border border-border bg-muted/50 px-3 py-2 text-body-lg md:text-body text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";
  const labelCls = "block text-caption font-semibold text-foreground-secondary mb-1";

  const validationErrorList = Object.entries(errors)
    .filter(([key, err]) => key !== "root" && err?.message)
    .map(([field, err]) => ({
      field: FIELD_LABELS[field] || field,
      message: err?.message || "Invalid value",
    }));

  const rootError = errors.root?.message;
  const hasValidationErrors = validationErrorList.length > 0;
  const hasSummaryErrors = hasValidationErrors || Boolean(rootError);

    return {
        open, onClose, editPlan, isEdit, register, handleSubmit, setValue, control, errors,
        isSubmitting, formType, isDefault, notificationChannels, onValidSubmit, onInvalidSubmit,
        inputCls, labelCls, validationErrorList, rootError, hasValidationErrors, hasSummaryErrors,
    };
}
