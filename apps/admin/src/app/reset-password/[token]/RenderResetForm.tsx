"use client";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import Link from "next/link";
import { Lock, Eye, EyeOff, AlertCircle, Loader2, ArrowLeft, Form, FormItem, FieldRoot, FieldControl, FieldLabel, FieldMessage, InputGroup, InputPrefix, InputSuffix, Input, FieldDescription } from "@esparex/ui";
import { useResetPassword, type ResetPasswordValues } from './useResetPassword';

export function renderResetForm(resetPasswordState: ReturnType<typeof useResetPassword>) {
    const {
        showPassword, setShowPassword, showConfirmPassword, setShowConfirmPassword, submitting,
        errorMessage, form, onSubmit,
    } = resetPasswordState;
    return (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {([
              { name: 'password', label: 'New Password', visible: showPassword, toggle: setShowPassword },
              { name: 'confirmPassword', label: 'Confirm New Password', visible: showConfirmPassword, toggle: setShowConfirmPassword },
            ] as const).map(({ name, label, visible, toggle }) => (
              <FieldRoot<ResetPasswordValues, typeof name>
                key={name}
                name={name}
                render={({ field }) => (
                  <FormItem className="gap-0 space-y-1.5">
                    <FieldLabel className="text-caption font-semibold text-foreground-secondary ml-0.5">
                      {label}
                    </FieldLabel>
                    <InputGroup>
                      <InputPrefix>
                        <Lock size={18} className="text-foreground-subtle" />
                      </InputPrefix>
                      <FieldControl animateOnError>
                        <Input
                          placeholder="••••••••••••"
                          type={visible ? "text" : "password"}
                          autoComplete="new-password"
                          className="pl-10 pr-10 h-11 text-body-lg md:text-body bg-background/50 focus:bg-background transition-colors"
                          disabled={submitting}
                          {...field}
                        />
                      </FieldControl>
                      <InputSuffix>
                        <button
                          type="button"
                          onClick={() => toggle(!visible)}
                          className="flex items-center justify-center h-full w-full rounded-sm text-foreground-subtle hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                          aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
                        >
                          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </InputSuffix>
                    </InputGroup>
                    {name === 'password' && (
                      <FieldDescription className="ml-0.5 text-tiny text-foreground-subtle">
                        Min 8 chars with uppercase, lowercase, and a number.
                      </FieldDescription>
                    )}
                    <FieldMessage className="ml-0.5 text-caption" />
                  </FormItem>
                )}
              />
            ))}

            {errorMessage && (
              <div className="space-y-2">
                <div role="alert" className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl text-caption font-semibold animate-in fade-in duration-200">
                  <AlertCircle size={15} className="shrink-0 text-destructive" />
                  <span>{errorMessage}</span>
                </div>
                <div className="text-center">
                  <Link
                    href={ADMIN_UI_ROUTES.forgotPassword()}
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
                href={ADMIN_UI_ROUTES.login()}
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
