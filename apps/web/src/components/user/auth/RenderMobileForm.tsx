"use client";
import { OTP_LENGTH } from "@/lib/otpHelpers";
import { cn } from "@/lib/utils";
import { FieldRoot, FormItem, FieldControl, FieldDescription, FieldLabel, FieldMessage, Input, FormError as UiFormError, Loader2 } from "@esparex/ui";
import { normalizeIndianMobileInput, type LoginFormValues } from "@esparex/contracts";
import { type LoginMobileStepProps } from './loginMobileStepTypes';

export function renderMobileForm(props: LoginMobileStepProps) {
    const { form, isValidMobile, mobileValue } = props;
    const { backendReady, isSendingOTP, authError, clearAuthErrorOfTypes, isSendRateLimited, sendRateLimitMessage, getMobileLockInfo } = props.flow;
    return (
        <div className="space-y-2.5 sm:space-y-4 [[data-keyboard-open=true]_&]:space-y-1.5">
          <FieldRoot<LoginFormValues, "mobile">
            name="mobile"
            render={({ field }) => (
              <FormItem className="gap-0 space-y-2 text-left">
                <FieldLabel className="text-body font-medium text-foreground">
                  Mobile Number
                </FieldLabel>
                <div
                  className={cn(
                    "flex items-center h-12 rounded-xl border border-border/80 bg-background transition-colors shadow-sm overflow-hidden",
                    "focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20",
                    isValidMobile && "border-primary/80 ring-2 ring-primary/10"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="flex items-center justify-center h-full px-3.5 bg-muted/30 border-r border-border/70 text-foreground font-medium text-body shrink-0 select-none"
                  >
                    +91
                  </span>
                  <FieldControl>
                    <Input
                      type="tel"
                      enterKeyHint="send"
                      placeholder="9876543210"
                      maxLength={16}
                      className="h-full border-0 rounded-none bg-transparent px-3.5 text-body-lg md:text-body tracking-wider font-normal text-foreground focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none flex-1 min-w-0"
                      autoComplete="tel"
                      inputMode="numeric"
                      {...field}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (isValidMobile && backendReady && !isSendingOTP && !isSendRateLimited && !getMobileLockInfo(mobileValue)?.remainingSeconds) {
                            e.currentTarget.form?.requestSubmit();
                          }
                        }
                      }}
                      onChange={(e) => {
                        field.onChange(normalizeIndianMobileInput(e.target.value));
                        form.clearErrors("mobile");
                        clearAuthErrorOfTypes(["generic"]);
                      }}
                      onPaste={(e) => {
                        const pasted = e.clipboardData?.getData("text");
                        if (pasted) {
                          e.preventDefault();
                          field.onChange(normalizeIndianMobileInput(pasted));
                          form.clearErrors("mobile");
                          clearAuthErrorOfTypes(["generic"]);
                        }
                      }}
                    />
                  </FieldControl>
                </div>
                <FieldMessage className="text-caption mt-1">
                  {isSendRateLimited ? sendRateLimitMessage : undefined}
                </FieldMessage>
                <FieldDescription className="text-tiny text-muted-foreground mt-1">
                  A {OTP_LENGTH}-digit verification code will be sent to your WhatsApp
                </FieldDescription>
              </FormItem>
            )}
          />

          {authError?.type === "generic" && (
            <UiFormError message={authError.message} className="mt-0" />
          )}

          {authError?.type === "blocked" && (
            <UiFormError message={authError.message} className="mt-0 text-center" />
          )}

          {!backendReady && (
            <div className="rounded-2xl border border-warning/20 bg-warning/10 p-3 space-y-1" role="status">
              <p className="text-caption font-semibold text-warning flex items-center gap-2">
                <Loader2 className="animate-spin size-[theme(spacing[3.5])] text-warning" />
                Waking up server...
              </p>
              <p className="text-tiny text-warning">
                Our high-security backend is initializing. Please wait a few seconds.
              </p>
            </div>
          )}
        </div>
    );
}
