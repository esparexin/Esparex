"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { emailSchema } from "@esparex/contracts";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { normalizeAdminRedirectUrl } from "@/lib/normalizeAdminRedirect";
import { AdminApiError } from "@/lib/api/adminClient";

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required."),
  twoFactorCode: z.string().optional(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

const AUTH_LOADING_TIMEOUT_MS = 4000;

export function useAdminLogin() {

  const router = useRouter();
  const params = useSearchParams();
  const { login, admin, loading: authLoading } = useAdminAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [requires2FA, setRequires2FA] = useState(false);
  const [authCheckTimedOut, setAuthCheckTimedOut] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      twoFactorCode: "",
    },
  });

  const twoFactorCodeValue = useWatch({
    control: form.control,
    name: "twoFactorCode",
  });

  useEffect(() => {
    if (!authLoading) return;
    const id = setTimeout(() => setAuthCheckTimedOut(true), AUTH_LOADING_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [authLoading]);

  useEffect(() => {
    if (!authLoading && admin) {
      const nextPath = normalizeAdminRedirectUrl(params.get("next"));
      void router.replace(nextPath);
    }
  }, [admin, authLoading, router, params]);

  useEffect(() => {
    if (requires2FA) {
      const id = setTimeout(() => {
        form.setFocus("twoFactorCode");
      }, 60);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [requires2FA, form]);

  // Strip non-digits from 2FA input
  useEffect(() => {
    if (twoFactorCodeValue) {
      const cleaned = twoFactorCodeValue.replace(/\D/g, "").slice(0, 6);
      if (cleaned !== twoFactorCodeValue) {
        form.setValue("twoFactorCode", cleaned);
      }
    }
  }, [twoFactorCodeValue, form]);

  const onSubmit = async (values: LoginFormValues) => {
    if (requires2FA && (!values.twoFactorCode || values.twoFactorCode.length < 6)) {
      form.setError("twoFactorCode", { message: "6-digit code is required." });
      return;
    }

    setSubmitting(true);
    setError("");
    const nextPath = normalizeAdminRedirectUrl(params.get("next"));

    try {
      await login({
        email: values.email,
        password: values.password,
        twoFactorCode: values.twoFactorCode || undefined,
      });
      void router.replace(nextPath);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 403) {
        const payload = err.payload;
        const errorObj =
          typeof payload.error === "object" && payload.error !== null
            ? (payload.error as { code?: unknown; details?: unknown })
            : undefined;
        const errorDetails =
          typeof errorObj?.details === "object" && errorObj.details !== null
            ? (errorObj.details as { requires2FA?: unknown })
            : undefined;
        const code =
          (typeof errorObj?.code === "string" ? errorObj.code : undefined) ??
          payload.code;
        const requires2FASignal =
          code === "ADMIN_2FA_REQUIRED" ||
          errorDetails?.requires2FA === true;

        if (requires2FASignal) {
          setRequires2FA(true);
          setError("Enter your 2FA code to complete sign-in.");
          return;
        }
      }

      const message =
        err instanceof AdminApiError
          ? AdminApiError.resolveMessage(err, "Login failed. Please try again.")
          : err instanceof Error
          ? err.message
          : "Login failed. Please try again.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

    return {
        authLoading, showPassword, setShowPassword, error, submitting, requires2FA, authCheckTimedOut,
        form, onSubmit,
    };
}
