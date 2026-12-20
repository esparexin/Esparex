"use client";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import { AdminAuthCard } from "@/components/auth/AdminAuthCard";
import { CheckCircle2 } from "@esparex/ui";
import { useResetPassword } from './useResetPassword';
import { renderResetForm } from './RenderResetForm';

export default function ResetPasswordPage() {
    const resetPasswordState = useResetPassword();
    const { router, isSuccess } = resetPasswordState;

  return (
    <AdminAuthCard
      title={isSuccess ? "Password Reset Complete" : "Set New Password"}
      subtitle={
        isSuccess
          ? "Your password has been securely updated. You can now sign in with your new credentials."
          : "Choose a strong new password for your admin account."
      }
    >
      {isSuccess ? (
            <div className="space-y-6 text-center">
              <div className="mx-auto w-14 h-14 rounded-full bg-success/10 border border-success/20 flex items-center justify-center text-success animate-in zoom-in-75 duration-300">
                <CheckCircle2 size={32} />
              </div>
              <div className="space-y-2">
                <p className="text-body-sm text-foreground-secondary">
                  Your password has been changed. Any active admin sessions have been revoked for your security.
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => router.push(ADMIN_UI_ROUTES.login())}
                  className="w-full h-11 bg-primary text-primary-foreground rounded-xl font-semibold text-body shadow-md shadow-primary/25 hover:bg-primary/90 active:scale-[0.99] transition-all flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <span>Sign In Now</span>
                </button>
              </div>
            </div>
          ) : (
            renderResetForm(resetPasswordState)
          )}
    </AdminAuthCard>
  );
}
