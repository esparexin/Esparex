"use client";
import { type LoginOtpStepProps } from './loginOtpStepTypes';

export function useOtpEntryView({
  form,
  flow,
  mobileValue,
  nameValue,
  otpValue,
  handleEditMobile,
  handleResend,
}: LoginOtpStepProps) {

  const {
    step,
    existingUserName,
    isSendingOTP,
    isVerifying,
    authError,
    requiresName,
    isBlocked,
    isLocked,
    isSendRateLimited,
    isVerifyRateLimited,
    canResend,
    otpErrorMessage,
    otpRateLimitMessage,
    lockRemainingSeconds,
    resendRemainingSeconds,
    rateLimitRemainingSeconds,
  } = flow;

  const otpInputDisabled = isBlocked || isLocked || (requiresName && !nameValue.trim());
  const isOtpComplete = otpValue.length === 6;

    return {
        form, mobileValue, nameValue, handleEditMobile, handleResend, step, existingUserName,
        isSendingOTP, isVerifying, authError, requiresName, isBlocked, isLocked, isSendRateLimited,
        isVerifyRateLimited, canResend, otpErrorMessage, otpRateLimitMessage, lockRemainingSeconds,
        resendRemainingSeconds, rateLimitRemainingSeconds, otpInputDisabled, isOtpComplete,
    };
}
