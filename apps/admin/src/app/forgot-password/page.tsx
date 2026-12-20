"use client";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import Link from "next/link";
import { AdminAuthCard } from "@/components/auth/AdminAuthCard";
import { ArrowLeft, CheckCircle2 } from "@esparex/ui";
import { usePasswordRecovery } from './usePasswordRecovery';
import { renderRecoveryForm } from './RenderRecoveryForm';

export default function ForgotPasswordPage() {
    const passwordRecoveryState = usePasswordRecovery();
    const { isSuccess } = passwordRecoveryState;

  return (
    <AdminAuthCard
      title={isSuccess ? "Check Your Email" : "Forgot Password"}
      subtitle={
        isSuccess
          ? "If your email is registered in our system, you will receive a password reset link shortly."
          : "Enter your registered email address and we will send you a link to reset your password."
      }
    >
      {isSuccess ? (
            <div className="space-y-6 text-center">
              <div className="mx-auto w-14 h-14 rounded-full bg-success/10 border border-success/20 flex items-center justify-center text-success animate-in zoom-in-75 duration-300">
                <CheckCircle2 size={32} />
              </div>
              <div className="space-y-2">
                <p className="text-body-sm text-foreground-secondary">
                  The link will expire in <span className="font-semibold text-foreground">10 minutes</span>. Please check your inbox and spam folder.
                </p>
              </div>

              <div className="pt-2">
                <Link
                  href={ADMIN_UI_ROUTES.login()}
                  className="w-full h-11 bg-primary text-primary-foreground rounded-xl font-semibold text-body shadow-md shadow-primary/25 hover:bg-primary/90 active:scale-[0.99] transition-all flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
                  <span>Return to Sign In</span>
                </Link>
              </div>
            </div>
          ) : (
            renderRecoveryForm(passwordRecoveryState)
          )}
    </AdminAuthCard>
  );
}
