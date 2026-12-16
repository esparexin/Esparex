"use client";
import { Pencil } from "@esparex/ui";
import { formatSeconds } from "@/lib/otpHelpers";
import { FieldRoot, FormItem, FieldControl, FieldDescription, FieldLabel, FieldMessage, Input, ControlledOtp, FormError as UiFormError } from "@esparex/ui";
import type { LoginFormValues } from "@esparex/contracts";
import { useOtpEntryView } from './useOtpEntryView';

export function renderOtpForm(otpEntryViewState: NonNullable<ReturnType<typeof useOtpEntryView>>) {
    const {
        form, mobileValue, handleEditMobile, step, existingUserName, isSendingOTP, authError, isBlocked,
        isLocked, otpErrorMessage, otpRateLimitMessage, lockRemainingSeconds, otpInputDisabled,
    } = otpEntryViewState;
    return (
        <div className="space-y-4">
          {/* Recipient Notice & Change */}
          <div className="flex flex-col items-center justify-center gap-0.5 text-center -mt-2 sm:-mt-3 pb-1">
            {existingUserName && step === "enterOtp" && (
              <p className="text-body font-semibold text-foreground">
                Welcome back, <span className="font-bold">{existingUserName}</span>!
              </p>
            )}
            <p className="text-body text-muted-foreground font-medium leading-normal">
              Code sent via WhatsApp to
            </p>
            <div className="inline-flex items-center justify-center gap-2 mt-0.5">
              <span className="font-bold text-foreground tracking-wide text-body leading-normal whitespace-nowrap">
                +91 {mobileValue}
              </span>
              <button
                type="button"
                onClick={handleEditMobile}
                disabled={isSendingOTP}
                aria-label="Edit mobile number"
                className="relative inline-flex items-center gap-1 text-primary hover:text-primary/80 font-semibold text-caption leading-normal underline underline-offset-2 cursor-pointer shrink-0 before:absolute before:inset-[-9px] before:content-['']"
              >
                <span>Change</span>
                <Pencil size={11} className="shrink-0" />
              </button>
            </div>
          </div>

          {authError?.type === "blocked" && (
            <UiFormError message={authError.message} className="text-center" />
          )}

          {step === "locked" && (
            <div className="text-center p-3 bg-warning/10 rounded-xl border border-warning/30 space-y-0.5" role="alert">
              <p className="text-caption font-bold text-foreground">
                Too many incorrect OTP attempts.
              </p>
              <p className="text-caption text-foreground">
                Account locked. Try again in {formatSeconds(lockRemainingSeconds)}
              </p>
            </div>
          )}

          {!isLocked && otpRateLimitMessage && (
            <UiFormError message={otpRateLimitMessage} className="text-center" />
          )}

          {step === "enterNameAndOtp" && (
            <FieldRoot<LoginFormValues, "name">
              name="name"
              render={({ field }) => (
                <FormItem className="gap-0 space-y-2 text-left">
                  <FieldLabel className="text-body sm:text-body-lg font-medium text-foreground">
                    Your Full Name <span className="text-destructive">*</span>
                  </FieldLabel>
                  <FieldControl>
                    <Input
                      placeholder="Enter your name"
                      className="h-12 px-4 text-body-lg md:text-body font-medium bg-background border-border/80 rounded-xl focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring transition-all shadow-sm"
                      disabled={isBlocked || isLocked}
                      autoComplete="name"
                      {...field}
                      onChange={(e) => {
                        field.onChange(e);
                        form.clearErrors("name");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && field.value?.trim()) {
                          e.preventDefault();
                          const firstOtpInput = document.getElementById("otp-digit-1") as HTMLInputElement | null;
                          firstOtpInput?.focus({ preventScroll: true });
                        }
                      }}
                    />
                  </FieldControl>
                  <FieldDescription className="sr-only">Enter your name before entering the verification code.</FieldDescription>
                  <FieldMessage className="text-caption mt-1" />
                </FormItem>
              )}
            />
          )}

          <div className="space-y-2 text-center">
            <ControlledOtp<LoginFormValues, "otp">
              name="otp"
              length={6}
              disabled={otpInputDisabled}
              autoFocus={step === "enterOtp"}
              className="justify-center py-1 sm:py-2"
            />
            <p className="text-body text-muted-foreground font-normal">
              Enter the 6-digit code sent to your WhatsApp
            </p>
          </div>

          {otpErrorMessage && (
            <UiFormError message={otpErrorMessage} className="text-center text-caption text-destructive m-0" />
          )}
        </div>
    );
}
