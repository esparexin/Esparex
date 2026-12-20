"use client";

import { useEffect, useRef } from "react";
import type { LoginFormValues } from "@esparex/contracts";
import type { AuthStep } from "@/hooks/useOtpFlow";

export function focusLoginField(form: HTMLFormElement | null, field: keyof LoginFormValues) {
    const input = form?.elements.namedItem(field);
    if (input instanceof HTMLInputElement && !input.disabled && document.activeElement !== input) {
        input.focus({ preventScroll: true });
    }
}

export function useLoginStepFocus(step: AuthStep) {
    const formRef = useRef<HTMLFormElement>(null);
    // The opening Sheet already owns initial mobile focus.
    const previous = useRef(step);
    useEffect(() => {
        if (previous.current === step) return;
        previous.current = step;
        if (step === "enterNameAndOtp") focusLoginField(formRef.current, "name");
        if (step === "enterOtp") focusLoginField(formRef.current, "otp");
        if (step === "enterMobile") focusLoginField(formRef.current, "mobile");
    }, [step]);
    return formRef;
}
