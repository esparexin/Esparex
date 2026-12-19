import * as React from "react";
import type { OtpInputProps } from "./otpInputTypes";

export const DEFAULT_OTP_LENGTH = 6;

export function useOtpDigits({
  length = DEFAULT_OTP_LENGTH, value, onChange, onComplete, disabled,
}: OtpInputProps) {
  const [local, setLocal] = React.useState("");
  const otp = value ?? local;

  function update(raw: string) {
    const next = raw.replace(/\D/g, "").slice(0, length);
    if (disabled || next === otp) return;
    if (value === undefined) setLocal(next);
    onChange?.(next);
    if (next.length === length) onComplete?.(next);
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const field = event.currentTarget;
    const text = event.clipboardData.getData("text");
    const digits = text.replace(/\D/g, "");
    if (digits.length < length && digits === text) return;
    event.preventDefault();
    if (!digits) return;
    if (digits.length >= length) {
      update(digits);
    } else {
      update(otp.slice(0, field.selectionStart ?? otp.length) + digits + otp.slice(field.selectionEnd ?? otp.length));
    }
  }

  return { otp, length, update, handlePaste };
}
