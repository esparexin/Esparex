"use client";
import { Loader2 } from "@esparex/ui";
import { formatSeconds } from "@/lib/otpHelpers";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { Button } from "@esparex/ui";
import { useOtpEntryView } from './useOtpEntryView';
import { renderOtpForm } from './RenderOtpForm';
import { type LoginOtpStepProps } from './loginOtpStepTypes';

export function LoginOtpStep(props: LoginOtpStepProps) {
    const otpEntryViewState = useOtpEntryView(props);
    const {
        nameValue, handleResend, isSendingOTP, isVerifying, requiresName, isBlocked, isLocked,
        isSendRateLimited, isVerifyRateLimited, canResend, resendRemainingSeconds,
        rateLimitRemainingSeconds, isOtpComplete,
    } = otpEntryViewState;

  return (
    <div className="flex min-h-0 flex-col gap-2">
      {renderOtpForm(otpEntryViewState)}

      {/* Screen Reader Live Status for Timer */}
      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {resendRemainingSeconds > 0
          ? `Resend available in ${formatSeconds(resendRemainingSeconds)}`
          : "Resend on WhatsApp is now available"}
      </span>

      <div className="flex shrink-0 items-center gap-2 py-1">
        <Button
          type="button"
          variant="outline"
          onClick={handleResend}
          disabled={!canResend || isSendingOTP || isVerifying}
          className="h-12 px-4 rounded-xl text-body font-medium border border-border/80 bg-background hover:bg-muted/60 text-foreground transition-colors cursor-pointer shrink-0 disabled:opacity-60 shadow-sm flex items-center justify-center gap-1.5"
        >
          {isSendingOTP ? (
            <>
              <Loader2 className="animate-spin mr-1.5" size={16} />
              Sending…
            </>
          ) : resendRemainingSeconds > 0 ? (
            `Resend in ${formatSeconds(resendRemainingSeconds)}`
          ) : isSendRateLimited ? (
            `Resend (${formatSeconds(rateLimitRemainingSeconds)})`
          ) : (
            <>
              <WhatsAppIcon className="w-4 h-4 shrink-0 text-success-dark dark:text-success fill-current" />
              <span>Resend OTP</span>
            </>
          )}
        </Button>
        <Button
          type="submit"
          disabled={
            isVerifying ||
            isBlocked ||
            isLocked ||
            isVerifyRateLimited ||
            !isOtpComplete ||
            (requiresName && !nameValue.trim())
          }
          className="flex-1 h-12 rounded-xl font-semibold text-body bg-success-dark hover:bg-success-dark hover:brightness-95 text-white shadow-sm shadow-success/20 transition-colors disabled:opacity-40 disabled:bg-success-dark disabled:text-white disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
        >
          {isVerifying && <Loader2 className="animate-spin mr-2" size={18} />}
          Verify OTP
        </Button>
      </div>
    </div>
  );
}
