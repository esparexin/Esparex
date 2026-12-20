"use client";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import Link from "next/link";
import { Mail, ArrowLeft, AlertCircle, Loader2, Form, FormItem, FieldRoot, FieldControl, FieldLabel, FieldMessage, InputGroup, InputPrefix, Input } from "@esparex/ui";
import { usePasswordRecovery, type ForgotPasswordValues } from './usePasswordRecovery';

export function renderRecoveryForm(passwordRecoveryState: ReturnType<typeof usePasswordRecovery>) {
    const { submitting, errorMessage, form, onSubmit } = passwordRecoveryState;
    return (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FieldRoot<ForgotPasswordValues, "email">
              name="email"
              render={({ field }) => (
                <FormItem className="gap-0 space-y-1.5">
                  <FieldLabel className="text-caption font-semibold text-foreground-secondary ml-0.5">
                    Email Address
                  </FieldLabel>
                  <InputGroup>
                    <InputPrefix>
                      <Mail size={18} className="text-foreground-subtle" />
                    </InputPrefix>
                    <FieldControl animateOnError>
                      <Input
                        placeholder="Your admin email address"
                        type="email"
                        autoComplete="email"
                        className="pl-10 h-11 text-body-lg md:text-body bg-background/50 focus:bg-background transition-colors"
                        disabled={submitting}
                        {...field}
                      />
                    </FieldControl>
                  </InputGroup>
                  <FieldMessage className="ml-0.5 text-caption" />
                </FormItem>
              )}
            />

            {errorMessage && (
              <div role="alert" className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl text-caption font-semibold animate-in fade-in duration-200">
                <AlertCircle size={15} className="shrink-0 text-destructive" />
                <span>{errorMessage}</span>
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
                <span>Send Reset Link</span>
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
