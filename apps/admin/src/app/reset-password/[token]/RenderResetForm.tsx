"use client";
import Link from "next/link";
import { Lock, Eye, EyeOff, AlertCircle, Loader2, ArrowLeft, Form, FieldRoot, FieldControl, FieldLabel, FieldMessage, InputGroup, InputPrefix, InputSuffix, Input, FieldDescription } from "@esparex/ui";
import { useResetPassword, type ResetPasswordValues } from './useResetPassword';

export function renderResetForm(resetPasswordState: ReturnType<typeof useResetPassword>) {
    const {
        showPassword, setShowPassword, showConfirmPassword, setShowConfirmPassword, submitting,
        errorMessage, form, onSubmit,
    } = resetPasswordState;
    return (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FieldRoot<ResetPasswordValues, "password">
              name="password"
              render={({ field }) => (
                <div className="space-y-1.5">
                  <FieldLabel className="text-caption font-semibold text-foreground-secondary ml-0.5">
                    New Password
                  </FieldLabel>
                  <FieldControl animateOnError>
                    <InputGroup>
                      <InputPrefix>
                        <Lock size={18} className="text-foreground-subtle" />
                      </InputPrefix>
                      <Input
                        placeholder="••••••••••••"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        className="pl-10 pr-10 h-11 text-body-lg md:text-body bg-background/50 focus:bg-background transition-colors"
                        disabled={submitting}
                        {...field}
                      />
                      <InputSuffix>
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="flex items-center justify-center h-full w-full rounded-sm text-foreground-subtle hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </InputSuffix>
                    </InputGroup>
                  </FieldControl>
                  <FieldDescription className="ml-0.5 text-tiny text-foreground-subtle">
                    Min 8 chars with uppercase, lowercase, and a number.
                  </FieldDescription>
                  <FieldMessage className="ml-0.5 text-caption" />
                </div>
              )}
            />

            <FieldRoot<ResetPasswordValues, "confirmPassword">
              name="confirmPassword"
              render={({ field }) => (
                <div className="space-y-1.5">
                  <FieldLabel className="text-caption font-semibold text-foreground-secondary ml-0.5">
                    Confirm New Password
                  </FieldLabel>
                  <FieldControl animateOnError>
                    <InputGroup>
                      <InputPrefix>
                        <Lock size={18} className="text-foreground-subtle" />
                      </InputPrefix>
                      <Input
                        placeholder="••••••••••••"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        className="pl-10 pr-10 h-11 text-body-lg md:text-body bg-background/50 focus:bg-background transition-colors"
                        disabled={submitting}
                        {...field}
                      />
                      <InputSuffix>
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="flex items-center justify-center h-full w-full rounded-sm text-foreground-subtle hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                          aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                        >
                          {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </InputSuffix>
                    </InputGroup>
                  </FieldControl>
                  <FieldMessage className="ml-0.5 text-caption" />
                </div>
              )}
            />

            {errorMessage && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl text-caption font-semibold animate-in fade-in duration-200">
                  <AlertCircle size={15} className="shrink-0 text-destructive" />
                  <span>{errorMessage}</span>
                </div>
                <div className="text-center">
                  <Link
                    href="/forgot-password"
                    className="text-caption font-medium text-primary hover:underline"
                  >
                    Request a new reset link
                  </Link>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 bg-primary text-primary-foreground rounded-xl font-semibold text-body shadow-md shadow-primary/25 hover:bg-primary/90 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <span>Update Password</span>
              )}
            </button>

            <div className="pt-2 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-caption font-medium text-foreground-secondary hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
              >
                <ArrowLeft size={14} />
                <span>Back to Sign In</span>
              </Link>
            </div>
          </form>
        </Form>
    );
}
