"use client";
import { notify } from "@/lib/feedback";
import { popupBus } from "@/lib/popup";
import { mapErrorToMessage } from "@/lib/errorMapper";

function getBackendErrorCode(error: unknown): string | undefined {
    if (!error || typeof error !== "object") return undefined;

    const record = error as {
        code?: unknown;
        context?: { backendErrorCode?: unknown };
        response?: { data?: { code?: unknown } };
    };

    if (typeof record.code === "string" && record.code.trim().length > 0) {
        return record.code;
    }

    if (typeof record.context?.backendErrorCode === "string" && record.context.backendErrorCode.trim().length > 0) {
        return record.context.backendErrorCode;
    }

    const responseCode = record.response?.data?.code;
    return typeof responseCode === "string" && responseCode.trim().length > 0 ? responseCode : undefined;
}

export function showSubmissionPolicyError(e: unknown): boolean {
    // 🛡️ Policy Guard: Intercept Business Required Threshold & Quota Exhaustion
    const backendErrorCode = getBackendErrorCode(e);
    if (backendErrorCode === 'BUSINESS_REQUIRED_THRESHOLD') {
        const limitMsg = mapErrorToMessage(e, "Business account required.");
        notify.error(limitMsg, {
            duration: 6000,
            description: "Please upgrade to a Business account or purchase a premium slot to post more spare parts."
        });
        return true;
    } else if (backendErrorCode === 'QUOTA_EXHAUSTED') {
        const quotaMsg = mapErrorToMessage(e, "Monthly posting limit reached.");
        notify.error(quotaMsg, {
            duration: 6000,
            description: "Buy an Ad Pack credit to continue posting or wait until your monthly limit resets."
        });
        return true;
    } else if (backendErrorCode === 'DUPLICATE_AD') {
        const record = e as {
            details?: { matchedAdId?: string };
            context?: { details?: { matchedAdId?: string } };
            response?: { data?: { details?: { matchedAdId?: string } } };
        };
        const matchedAdId = record.details?.matchedAdId || record.context?.details?.matchedAdId || record.response?.data?.details?.matchedAdId;

        popupBus.show({
            type: "warning",
            title: "Duplicate Ad",
            message: "This ad is already listed.",
            code: "DUPLICATE_AD",
            actions: [
                ...(matchedAdId ? [{
                    label: "Edit Existing Listing",
                    action: () => {
                        if (typeof window !== "undefined") {
                            window.location.href = `/post-ad?edit=${matchedAdId}`;
                        }
                    }
                }] : []),
                {
                    label: "View My Listings",
                    action: () => {
                        if (typeof window !== "undefined") {
                            window.location.href = "/account/ads";
                        }
                    }
                },
                {
                    label: "Close"
                }
            ]
        }, { dedupeKey: "DUPLICATE_AD" });
        return true;
    }
    return false;
}
