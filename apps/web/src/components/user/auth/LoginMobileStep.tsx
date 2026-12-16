"use client";
import { formatSeconds } from "@/lib/otpHelpers";
import { Button, Loader2 } from "@esparex/ui";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { renderMobileForm } from './RenderMobileForm';
import { type LoginMobileStepProps } from './loginMobileStepTypes';

export function LoginMobileStep(props: LoginMobileStepProps) {
    const { flow, isValidMobile, mobileValue } = props;

  const {
    backendReady,
    isSendingOTP,
    isSendRateLimited,
    rateLimitRemainingSeconds,
    getMobileLockInfo,
  } = flow;

  return (
    <div className="flex flex-col gap-3 sm:gap-6 flex-1 min-h-0 justify-start sm:justify-between [[data-keyboard-open=true]_&]:gap-2">
      {renderMobileForm(props)}

      <div className="pt-2 sm:pt-6 mt-2 sm:mt-auto pb-2 [[data-keyboard-open=true]_&]:pt-1 [[data-keyboard-open=true]_&]:mt-1">
        <Button
          type="submit"
          disabled={isSendingOTP || !isValidMobile || isSendRateLimited || Boolean(getMobileLockInfo(mobileValue)?.remainingSeconds) || !backendReady}
          className="w-full h-12 rounded-xl font-semibold text-body bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/20 transition-colors disabled:opacity-40 disabled:bg-primary disabled:text-primary-foreground disabled:shadow-none disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
        >
          {isSendingOTP ? (
            <Loader2 className="animate-spin" size={18} />
          ) : (
            <WhatsAppIcon className="w-5 h-5 shrink-0 fill-current" />
          )}
          <span>
            {!backendReady
              ? "Connecting…"
              : isSendRateLimited
              ? `WhatsApp OTP (${formatSeconds(rateLimitRemainingSeconds)})`
              : "WhatsApp OTP"}
          </span>
        </Button>
      </div>
    </div>
  );
}
