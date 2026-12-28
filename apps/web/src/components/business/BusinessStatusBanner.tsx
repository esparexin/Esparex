"use client";

import { AlertTriangle, ArrowRight, Button, Clock, XCircle } from "@esparex/ui";
import type { BusinessStatusValue } from "@esparex/contracts";

interface BusinessStatusBannerProps {
    status: BusinessStatusValue;
    rejectionReason?: string;
    onAction?: () => void;
}

export function BusinessStatusBanner({ status, rejectionReason, onAction }: BusinessStatusBannerProps) {
    if (status !== "pending" && status !== "rejected" && status !== "suspended") return null;

    const config = {
        pending: {
            icon: <Clock className="w-4 h-4 text-warning-dark dark:text-warning shrink-0" />,
            bg: "bg-warning/10 border-warning/20 shadow-sm",
            title: "Business application under review",
            description: "We’re reviewing your business documents.",
            actionLabel: "View application",
        },
        rejected: {
            icon: <XCircle className="w-4 h-4 text-destructive shrink-0" />,
            bg: "bg-destructive/5 border-destructive/20 shadow-sm",
            title: "Business application rejected",
            description: rejectionReason ?? "Review your details and documents before resubmitting.",
            actionLabel: "Review application",
        },
        suspended: {
            icon: <AlertTriangle className="w-4 h-4 text-warning-dark dark:text-warning shrink-0" />,
            bg: "bg-warning/10 border-warning/20 shadow-sm",
            title: "Business account suspended",
            description: "Your business account has been suspended. Contact support for assistance.",
            actionLabel: "View business",
        }
    };

    const current = config[status];

    return (
        <aside role="status" className={`mb-3 flex flex-col gap-1 rounded-xl border px-3 pt-3 sm:mb-4 sm:flex-row sm:items-center sm:gap-4 sm:px-4 sm:py-3 ${current.bg}`}>
            <div className="flex min-w-0 flex-1 items-start gap-2">
                <span aria-hidden="true" className="mt-1">{current.icon}</span>
                <div className="min-w-0 space-y-1 text-body">
                    <p className="font-semibold text-foreground">{current.title}</p>
                    <p className="whitespace-pre-line break-words text-foreground-secondary">{current.description}</p>
                </div>
            </div>
            {onAction && (
                <Button type="button" onClick={onAction} variant="ghost"
                    className="ml-3 min-h-11 shrink-0 self-start gap-1 px-3 text-body font-semibold text-foreground sm:ml-auto sm:self-center sm:border sm:border-border sm:bg-card">
                    {current.actionLabel}
                    <ArrowRight aria-hidden="true" className="size-4" />
                </Button>
            )}
        </aside>
    );
}
