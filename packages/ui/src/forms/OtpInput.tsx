import * as React from "react";
import { cn } from "../utils";
import { Input } from "./Input";
import { useOtpDigits } from './useOtpDigits';
import { type OtpInputProps } from './otpInputTypes';

export { type OtpInputProps } from './otpInputTypes';
export const OtpInput = React.forwardRef<HTMLDivElement, OtpInputProps>(
  ({ length = 6, value = "", onChange, onComplete, disabled, hasError, autoFocus, className, ...props }, ref) => {
    const { inputRefs, otp, handleChange, handleKeyDown, handlePaste } = useOtpDigits({
      length, value, onChange, onComplete, disabled, autoFocus,
    });
    return (
      <div
        ref={ref}
        role="group"
        aria-label={`${length}-digit verification code`}
        className={cn("flex items-center justify-between gap-1.5 gap-2 sm:gap-2.5 py-2 w-full max-w-full", className)}
        {...props}
      >
        {otp.map((digit, index) => (
          <Input
            key={index}
            id={`otp-digit-${index + 1}`}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(index, e)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={(e) => handlePaste(index, e)}
            disabled={disabled}
            className={cn(
              "h-12 min-h-[48px] w-[42px] w-11 sm:w-12 px-0 text-center font-mono text-xl sm:text-2xl font-semibold rounded-xl bg-background hover:bg-muted/30 focus-visible:bg-background border-border/80 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 transition-all shadow-sm flex-1 max-w-[50px] min-w-0",
              hasError && "border-destructive ring-4 ring-destructive/15 focus-visible:ring-destructive/20 focus-visible:border-destructive"
            )}
            inputMode="numeric"
            aria-label={`OTP digit ${index + 1}`}
            aria-invalid={hasError}
            autoComplete={index === 0 ? "one-time-code" : "off"}
          />
        ))}
      </div>
    );
  }
);

OtpInput.displayName = "OtpInput";
