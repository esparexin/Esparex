"use client";
import type { AuthStep, AuthError } from "./useOtpFlowTypes";

export interface OtpFlowState {
    step: AuthStep;
    existingUserName: string;
    isSendingOTP: boolean;
    isVerifying: boolean;
    authError: AuthError;
    clearAuthErrorOfTypes: (types: Array<NonNullable<AuthError>["type"]>) => void;
    isOtpStep: boolean;
    requiresName: boolean;
    isBlocked: boolean;
    isLocked: boolean;
    isSendRateLimited: boolean;
    isVerifyRateLimited: boolean;
    canResend: boolean;
    sendRateLimitMessage: string;
    mobileServerError: (mobile: string) => string;
    otpErrorMessage: string;
    otpRateLimitMessage: string;
    lockRemainingSeconds: number;
    resendRemainingSeconds: number;
    rateLimitRemainingSeconds: number;
    backendReady: boolean;
    getMobileLockInfo: (mobileDigits: string) => { lockUntilMs: number; message: string; remainingSeconds: number } | null;
    requestOtp: (mobile: string, fallbackMessage?: string) => Promise<void>;
    handleResendOtp: (mobile: string) => Promise<void>;
    resetToMobileStep: (mobile?: string) => void;
    verifyOtpCode: (mobile: string, otpValue: string, newUserName?: string) => Promise<void>;
}
