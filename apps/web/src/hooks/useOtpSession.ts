"use client";
import { useCallback, useRef, useState } from "react";
import { authApi } from "@/lib/api/auth";
import { useAuth, useBackendReady } from "@/context/AuthContext";
import { formatMobileForApi, validateIndianMobile, normalizeTo10Digits } from "@/lib/mobileUtils";
import { useStateMachine } from "@/state-machines/useStateMachine";
import { otpAuthMachine } from "@/state-machines/otpAuthMachine";
import { useOtpTimers } from "./useOtpTimers";
import type { AuthStep, OtpEntryStep, AuthError, RateLimitScope } from "./useOtpFlowTypes";
import { RESEND_COOLDOWN_SECONDS, DEFAULT_RATE_LIMIT_RETRY_SECONDS, parseEpochMs, appendRateLimitCountdown } from "@/lib/otpHelpers";

export const resolveOtpReturnStep = (step: AuthStep): OtpEntryStep =>
    step === "enterNameAndOtp" ? "enterNameAndOtp" : "enterOtp";

export function useOtpSession(onLoginSuccess: () => void) {

    const { updateUser } = useAuth();
    const backendReady = useBackendReady();

    const [step, setStep] = useState<AuthStep>("enterMobile");
    const [existingUserName, setExistingUserName] = useState("");

    const [authError, setAuthError] = useState<AuthError>(null);

    const { state: machineState, send: sendMachine } = useStateMachine(otpAuthMachine);
    const isSendingOTP = machineState === "sendingOtp";
    const isVerifying = machineState === "verifyingOtp";

    const verifyingRef = useRef(false);

    const isOtpStep = step === "enterNameAndOtp" || step === "enterOtp" || step === "locked";
    const requiresName = step === "enterNameAndOtp";
    const isBlocked = authError?.type === "blocked";
    const isLocked = step === "locked";

    const handleLockReturn = useCallback(() => {
        setAuthError(null);
        setStep("enterMobile");
    }, []);

    const {
        setLockUntilMs, recordMobileLock, getMobileLockInfo,
        setResendAvailableAtMs,
        rateLimit, setRateLimit, clearRateLimit,
        lockRemainingSeconds, resendRemainingSeconds, rateLimitRemainingSeconds
    } = useOtpTimers(step, handleLockReturn);

    const clearAuthErrorOfTypes = useCallback((types: Array<NonNullable<AuthError>["type"]>) => {
        setAuthError((prev) => prev && types.includes(prev.type) ? null : prev);
    }, []);

    const isSendRateLimited = rateLimit?.scope === "send" && rateLimitRemainingSeconds > 0;
    const isVerifyRateLimited = rateLimit?.scope === "verify" && rateLimitRemainingSeconds > 0;

    const formatRateLimitMessage = useCallback(
        (message: string) => appendRateLimitCountdown(message, rateLimitRemainingSeconds > 0, rateLimitRemainingSeconds),
        [rateLimitRemainingSeconds]
    );

    const sendRateLimitMessage = isSendRateLimited && rateLimit ? formatRateLimitMessage(rateLimit.message) : "";

    const mobileServerError = useCallback((_mobile: string) => {
        return step === "enterMobile" && rateLimit?.scope === "send" ? formatRateLimitMessage(rateLimit.message) : "";
    }, [step, rateLimit, formatRateLimitMessage]);

    const otpErrorMessage = authError?.type === "invalid"
        ? `Invalid OTP.${typeof authError.attemptsLeft === "number" ? ` ${authError.attemptsLeft} attempts remaining.` : ""}`
        : "";
    const otpRateLimitMessage = step !== "enterMobile" && rateLimit ? formatRateLimitMessage(rateLimit.message) : "";

    const resetOtpSession = useCallback(() => {
        setAuthError(null);
        setLockUntilMs(null);
        setResendAvailableAtMs(null);
        clearRateLimit();
    }, [clearRateLimit, setLockUntilMs, setResendAvailableAtMs]);

    const resetToMobileStep = useCallback((mobile?: string) => {
        if (isOtpStep && mobile && validateIndianMobile(mobile)) {
             authApi.cancelOtp(formatMobileForApi(mobile)).catch(() => undefined);
        }
        resetOtpSession();
        setStep("enterMobile");
        setExistingUserName("");
        sendMachine("RESET");
    }, [isOtpStep, resetOtpSession, sendMachine]);

    const transitionToOtpStep = useCallback(
        (options: { isNewUser: boolean; existingName?: string }) => {
            const targetStep: AuthStep = options.isNewUser ? "enterNameAndOtp" : "enterOtp";
            setStep(targetStep);
            setExistingUserName(options.existingName || "");
            setAuthError(null);
            clearRateLimit();
            setResendAvailableAtMs(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
        },
        [clearRateLimit, setResendAvailableAtMs]
    );

    const applyLockedState = useCallback((lockUntil: string | number | undefined, targetMobile: string, fallbackMessage = "Too many incorrect OTP attempts.") => {
        const lockMs = parseEpochMs(lockUntil);
        if (!lockMs) return false;
        const digits10 = normalizeTo10Digits(targetMobile);
        clearRateLimit();
        recordMobileLock(digits10, lockMs, fallbackMessage);
        setStep("locked");
        setAuthError({ type: "locked", message: fallbackMessage });
        return true;
    }, [clearRateLimit, recordMobileLock]);

    const applyRateLimitState = useCallback((message: string, scope: RateLimitScope, retryAfterSeconds?: number) => {
        setRateLimit({ scope, message, untilMs: Date.now() + (retryAfterSeconds ?? DEFAULT_RATE_LIMIT_RETRY_SECONDS) * 1000 });
        setAuthError(null);
    }, [setRateLimit]);

    const applyOtpExpiredState = useCallback((returnStep: OtpEntryStep) => {
        setStep(returnStep);
        setResendAvailableAtMs(Date.now());
        clearRateLimit("verify");
        setAuthError({ type: "generic", message: "OTP expired. Please resend OTP." });
    }, [clearRateLimit, setResendAvailableAtMs]);

    return {
        onLoginSuccess, updateUser, backendReady, step, existingUserName, authError, setAuthError,
        sendMachine, isSendingOTP, isVerifying, verifyingRef, isOtpStep, requiresName, isBlocked,
        isLocked, getMobileLockInfo, setResendAvailableAtMs, clearRateLimit, lockRemainingSeconds,
        resendRemainingSeconds, rateLimitRemainingSeconds, clearAuthErrorOfTypes, isSendRateLimited,
        isVerifyRateLimited, sendRateLimitMessage, mobileServerError, otpErrorMessage,
        otpRateLimitMessage, resetToMobileStep, transitionToOtpStep, applyLockedState,
        applyRateLimitState, applyOtpExpiredState,
    };
}
