"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { adminRecoveryResponseSchema, emailSchema } from "@esparex/contracts";
import { adminFetch } from "@/lib/api/adminClient";
import { ADMIN_ROUTES } from "@/lib/api/routes";

const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export function usePasswordRecovery() {

  const [submitting, setSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (values: ForgotPasswordValues) => {
    try {
      setSubmitting(true);
      setErrorMessage(null);

      const response = await adminFetch(ADMIN_ROUTES.FORGOT_PASSWORD, {
        method: "POST",
        body: { email: values.email },
      });

      adminRecoveryResponseSchema.parse(response);
      setIsSuccess(true);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "An error occurred while requesting password reset. Please try again.";
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  };

    return { submitting, isSuccess, errorMessage, form, onSubmit };
}
