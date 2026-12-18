"use client";
import { Suspense } from "react";
import { AdminAuthCard } from "@/components/auth/AdminAuthCard";
import { LogIn, AlertCircle, Loader2, Form } from "@esparex/ui";
import { useAdminLogin } from './useAdminLogin';
import { renderLoginIdentity } from './RenderLoginIdentity';
import { renderLoginPassword } from './RenderLoginPassword';
import { renderLoginChallenge } from './RenderLoginChallenge';

function LoginForm() {
    const adminLoginState = useAdminLogin();
    const { authLoading, error, submitting, requires2FA, authCheckTimedOut, form, onSubmit } = adminLoginState;

  const showSpinner = authLoading && !submitting && !authCheckTimedOut;
  if (showSpinner) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <AdminAuthCard title="Sign In">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {renderLoginIdentity(adminLoginState)}

              {renderLoginPassword(adminLoginState)}

              {requires2FA && (
                renderLoginChallenge(adminLoginState)
              )}

              {error && (
                <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl text-caption font-semibold animate-in fade-in duration-200">
                  <AlertCircle size={15} className="shrink-0 text-destructive" />
                  <span>{error}</span>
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
                  <>
                    <span>Sign In</span>
                    <LogIn size={18} className="group-hover:translate-x-0.5 transition-transform" />
                  </>
                )}
              </button>
            </form>
          </Form>
    </AdminAuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
