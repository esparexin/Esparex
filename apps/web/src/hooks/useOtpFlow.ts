"use client";
import { useCallback, useMemo } from "react";
import { authApi } from "@/lib/api/auth";
import { haptics } from "@/lib/haptics";
import { formatMobileForApi } from "@/lib/mobileUtils";
import type { AuthStep, OtpEntryStep, AuthError, RateLimitScope } from "./useOtpFlowTypes";
import { OTP_LENGTH, RESEND_COOLDOWN_SECONDS, OTP_INVALID_CODE, BLOCKED_ERROR_CODES, mapAuthError, extractAuthMeta, isOtpExpired, isRateLimitedError } from "@/lib/otpHelpers";
import { useOtpSession, resolveOtpReturnStep } from './useOtpSession';
import { type OtpFlowState } from './otpFlowState';

export { type OtpFlowState } from './otpFlowState';
export type { AuthStep, OtpEntryStep, AuthError, RateLimitScope };

// Re-export constants to avoid breaking consuming components
export { OTP_LENGTH, RESEND_COOLDOWN_SECONDS };

export function useOtpFlow(...args: Parameters<typeof useOtpSession>): OtpFlowState {
    const otpSessionState = useOtpSession(...args);
    const {
        onLoginSuccess, updateUser, backendReady, step, existingUserName, authError, setAuthError,
        sendMachine, isSendingOTP, isVerifying, verifyingRef, isOtpStep, requiresName, isBlocked,
        isLocked, getMobileLockInfo, setResendAvailableAtMs, clearRateLimit, lockRemainingSeconds,
        resendRemainingSeconds, rateLimitRemainingSeconds, clearAuthErrorOfTypes, isSendRateLimited,
        isVerifyRateLimited, sendRateLimitMessage, mobileServerError, otpErrorMessage,
        otpRateLimitMessage, resetToMobileStep, transitionToOtpStep, applyLockedState,
        applyRateLimitState, applyOtpExpiredState,
    } = otpSessionState;

    const requestOtp = useCallback(
        async (mobile: string, fallbackMessage = "Failed to send OTP. Please try again.") => {
            sendMachine("SEND_OTP");
            setAuthError(null);
            let success = false;
            try {
                const result = await authApi.login(formatMobileForApi(mobile));
                if (!result.success) {
                    if (applyLockedState(result.lockUntil, mobile, result.error || "Too many incorrect OTP attempts.")) return;
                    if (isRateLimitedError({ code: result.code, message: result.error })) {
                        applyRateLimitState(result.error || "Too many OTP requests", "send");
                        return;
                    }
                    throw new Error(result.error || fallbackMessage);
                }
                transitionToOtpStep({ isNewUser: Boolean(result.isNewUser), existingName: result.name });
                success = true;
            } catch (err: unknown) {
                const meta = extractAuthMeta(err);
                const message = mapAuthError(err, fallbackMessage);
                if (applyLockedState(meta.lockUntil, mobile, message)) return;
                if (isRateLimitedError({ status: meta.status, code: meta.code, message })) {
                    applyRateLimitState(message, "send", meta.retryAfterSeconds);
                    return;
                }
                if (meta.status === 403 || (meta.code && BLOCKED_ERROR_CODES.has(meta.code))) {
                    haptics.error();
                    setAuthError({ type: "blocked", message });
                    return;
                }
                setAuthError({ type: "generic", message });
            } finally {
                sendMachine(success ? "OTP_SENT" : "FAIL");
            }
        },
        [setAuthError, applyLockedState, applyRateLimitState, transitionToOtpStep, sendMachine]
    );

    const verifyOtpCode = useCallback(
        async (mobile: string, otpValue: string, newUserName?: string) => {
            if (verifyingRef.current || isBlocked || isLocked || isVerifyRateLimited) return;
            const authStepBeforeVerify = step;
            if (otpValue.length !== OTP_LENGTH) {
                setAuthError({ type: "generic", message: "Please enter the 6-digit OTP code." });
                return;
            }
            setAuthError(null);
            verifyingRef.current = true;
            sendMachine("VERIFY_OTP");
            const returnStep = resolveOtpReturnStep(authStepBeforeVerify);
            let machineTransitioned = false;
            try {
                const result = await authApi.verify(
                    formatMobileForApi(mobile),
                    otpValue,
                    authStepBeforeVerify === "enterNameAndOtp" ? newUserName?.trim() : undefined
                );
                if (!result.success) {
                    if (applyLockedState(result.lockUntil, mobile, result.error || "Too many incorrect OTP attempts.")) return;
                    if (isOtpExpired(result.code, result.error)) { applyOtpExpiredState(returnStep); return; }
                    throw result;
                }
                if (result.user) updateUser(result.user);
                await new Promise<void>((resolve) => { requestAnimationFrame(() => resolve()); });
                setResendAvailableAtMs(null);
                clearRateLimit();
                haptics.success();
                sendMachine("SUCCESS");
                machineTransitioned = true;
                onLoginSuccess();
            } catch (err: unknown) {
                const meta = extractAuthMeta(err);
                const message = mapAuthError(err, "Invalid OTP. Please try again.");
                if (applyLockedState(meta.lockUntil, mobile, message)) return;
                if (isOtpExpired(meta.code, meta.error || message)) { applyOtpExpiredState(returnStep); return; }
                if (isRateLimitedError({ status: meta.status, code: meta.code, message })) {
                    applyRateLimitState(message, "verify", meta.retryAfterSeconds);
                    return;
                }
                if ((meta.code && BLOCKED_ERROR_CODES.has(meta.code)) || /permanently\s+(banned|blocked)|\bbanned\b|\bblocked\b/i.test(message)) {
                    haptics.error();
                    setAuthError({ type: "blocked", message });
                    sendMachine("FAIL");
                    machineTransitioned = true;
                    return;
                }
                haptics.warning();
                if (meta.code === OTP_INVALID_CODE || /invalid otp/i.test(message) || typeof meta.attemptsLeft === "number") {
                    setAuthError({ type: "invalid", attemptsLeft: meta.attemptsLeft });
                } else {
                    setAuthError({ type: "generic", message });
                }
                sendMachine("FAIL");
                machineTransitioned = true;
            } finally {
                verifyingRef.current = false;
                if (!machineTransitioned) sendMachine("FAIL");
            }
        },
        [setAuthError, verifyingRef, applyLockedState, applyOtpExpiredState, applyRateLimitState, clearRateLimit, isBlocked, isLocked, isVerifyRateLimited, onLoginSuccess, step, updateUser, sendMachine, setResendAvailableAtMs]
    );

    const handleResendOtp = useCallback(async (mobile: string) => {
        if (isSendingOTP || isVerifying || isBlocked || isLocked || isSendRateLimited) return;
        await requestOtp(mobile, "Resend failed. Please try again.");
    }, [isSendingOTP, isVerifying, isBlocked, isLocked, isSendRateLimited, requestOtp]);

    const canResend = useMemo(
        () => isOtpStep && resendRemainingSeconds === 0 && !isLocked && !isBlocked && !isSendRateLimited,
        [isBlocked, isLocked, isOtpStep, isSendRateLimited, resendRemainingSeconds]
    );

    return {
        backendReady, step, existingUserName,
        isSendingOTP, isVerifying,
        authError, clearAuthErrorOfTypes,
        isOtpStep, requiresName, isBlocked, isLocked, isSendRateLimited,
        isVerifyRateLimited, canResend, sendRateLimitMessage, mobileServerError, otpErrorMessage,
        otpRateLimitMessage, lockRemainingSeconds, resendRemainingSeconds, rateLimitRemainingSeconds,
        getMobileLockInfo, requestOtp, handleResendOtp, resetToMobileStep, verifyOtpCode,
    };
}
