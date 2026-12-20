import * as React from "react";
import { cn } from "../utils";
import { Input } from "./Input";
import { useOtpDigits } from "./useOtpDigits";
import type { OtpInputProps } from "./otpInputTypes";

export { DEFAULT_OTP_LENGTH } from "./useOtpDigits";
export { type OtpInputProps } from "./otpInputTypes";

export const OtpInput = React.forwardRef<HTMLDivElement, OtpInputProps>(
  (props, ref) => {
    const {
      id, name, inputRef, disabled, autoFocus, hasError, className,
      "aria-label": label, "aria-describedby": description, "aria-errormessage": errorMessage,
      "aria-invalid": invalid, value, length: size, onChange, onComplete,
      ...container
    } = props;
    const { otp, length, update, handlePaste } = useOtpDigits({ value, length: size, disabled, onChange, onComplete });
    // Autofill and formatted paste can replace the value without a select event.
    const [range, setRange] = React.useState({ value: otp, start: otp.length, end: otp.length });
    const selection = range.value === otp ? range : { start: otp.length, end: otp.length };
    const dimensions: React.CSSProperties & { "--otp-length": number } = { "--otp-length": length };
    const cursor = Math.min(selection.start, otp.length, length - 1);
    function trackSelection({ value: code, selectionStart, selectionEnd }: HTMLInputElement) {
      const start = selectionStart ?? code.length;
      const end = selectionEnd ?? start;
      setRange(previous => previous.value === code && previous.start === start && previous.end === end
        ? previous : { value: code, start, end });
    }
    return (
      <div ref={ref} className={cn("w-full py-2", className)} {...container}>
        <div className="group relative [container-type:inline-size]" style={dimensions} dir="ltr">
          <div aria-hidden="true" className={cn("flex", disabled && "opacity-50")}>
            {Array.from({ length }, (_, index) => {
              const selected = index >= selection.start && index < selection.end;
              const active = selection.start === selection.end ? index === cursor : selected;
              return (
                <span key={index} className={cn(
                  "mx-1 flex h-12 min-w-0 flex-1 items-center justify-center rounded-xl border border-input bg-background text-h3 font-semibold tabular-nums shadow-sm",
                  active && "group-focus-within:border-primary group-focus-within:ring-2 group-focus-within:ring-primary",
                  selected && "group-focus-within:bg-muted",
                  (hasError || invalid === true || invalid === "true") && "border-destructive"
                )}>
                  {otp[index]}
                </span>
              );
            })}
          </div>
          <Input
            ref={inputRef}
            id={id}
            name={name}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            enterKeyHint="done"
            autoFocus={autoFocus}
            maxLength={length}
            value={otp}
            disabled={disabled}
            aria-label={label ?? `${length}-digit verification code`}
            aria-describedby={description}
            aria-errormessage={errorMessage}
            aria-invalid={invalid ?? hasError}
            onChange={({ currentTarget }) => {
              update(currentTarget.value);
              trackSelection(currentTarget);
            }}
            onPaste={handlePaste}
            onSelect={({ currentTarget }) => trackSelection(currentTarget)}
            // Match native selection and hit testing to the equal-width visual cells.
            className="absolute inset-0 h-full cursor-text border-0 p-0 font-mono text-h3 tracking-[calc(100cqw/var(--otp-length)-1ch)] opacity-0 disabled:opacity-0"
          />
        </div>
      </div>
    );
  }
);
OtpInput.displayName = "OtpInput";
