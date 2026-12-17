"use client";
import { KeyRound, FieldRoot, FieldControl, FieldLabel, FieldMessage, InputGroup, Input, FieldDescription } from "@esparex/ui";
import { useAdminLogin, type LoginFormValues } from './useAdminLogin';

export function renderLoginChallenge(adminLoginState: ReturnType<typeof useAdminLogin>) {
    const { submitting } = adminLoginState;
    return (
        <FieldRoot<LoginFormValues, "twoFactorCode">
          name="twoFactorCode"
          render={({ field }) => (
            <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
              <FieldLabel className="text-caption font-semibold text-foreground-secondary ml-0.5 flex items-center gap-1.5">
                <KeyRound size={12} className="text-warning" />
                Two-Factor Authentication Code
                <span className="text-destructive">*</span>
              </FieldLabel>
              <FieldControl animateOnError>
                <InputGroup>
                  <Input
                    placeholder="6-digit code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    disabled={submitting}
                    className="h-11 text-center tracking-[0.25em] text-body-lg md:text-body bg-warning/10 border-warning focus-visible:ring-warning focus-visible:border-warning font-mono font-semibold"
                    {...field}
                  />
                </InputGroup>
              </FieldControl>
              <FieldDescription className="ml-0.5 text-tiny text-warning-dark">
                Open your authenticator app and enter the 6-digit code.
              </FieldDescription>
              <FieldMessage className="ml-0.5 text-caption" />
            </div>
          )}
        />
    );
}
