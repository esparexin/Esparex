"use client";
import { type ReactNode } from "react";
import type { LucideIcon } from "@esparex/ui";
import { Ban, CheckCircle2, PlayCircle, Shield } from "@esparex/ui";
import { type UserActionType } from "@/components/system/users/userManagement";

type ActionPresentation = {
    title: string;
    description: string;
    helper: ReactNode;
    confirmLabel: string;
    submittingLabel: string;
    icon: LucideIcon;
    headerClassName: string;
    actionClassName: string;
    requiresReason: boolean;
};

export const ACTION_PRESENTATION: Record<UserActionType, ActionPresentation> = {
    suspend: {
        title: "Suspend User",
        description: "You are about to suspend",
        helper: "Provide a clear reason so support and audit logs can explain the restriction.",
        confirmLabel: "Confirm Suspension",
        submittingLabel: "Suspending...",
        icon: Shield,
        headerClassName: "border-warning/20 bg-warning/10 text-warning-dark",
        actionClassName: "bg-warning hover:bg-warning-dark",
        requiresReason: true,
    },
    ban: {
        title: "Block User",
        description: "You are about to block",
        helper: "Provide a clear reason so support and audit logs can explain the restriction.",
        confirmLabel: "Confirm Block",
        submittingLabel: "Blocking...",
        icon: Ban,
        headerClassName: "border-destructive/20 bg-destructive/10 text-destructive",
        actionClassName: "bg-destructive hover:bg-destructive",
        requiresReason: true,
    },
    activate: {
        title: "Reactivate Account",
        description: "You are about to reactivate",
        helper: "This will restore account access and clear the user back to an active lifecycle state.",
        confirmLabel: "Reactivate Account",
        submittingLabel: "Reactivating...",
        icon: PlayCircle,
        headerClassName: "border-success/20 bg-success/10 text-success-dark",
        actionClassName: "bg-success hover:bg-success-dark",
        requiresReason: false,
    },
    verify: {
        title: "Verify User",
        description: "You are about to verify",
        helper: "This marks the account as trusted at the admin level.",
        confirmLabel: "Verify User",
        submittingLabel: "Verifying...",
        icon: CheckCircle2,
        headerClassName: "border-success/20 bg-success/10 text-success-dark",
        actionClassName: "bg-success hover:bg-success-dark",
        requiresReason: false,
    },
    unverify: {
        title: "Revoke Verification",
        description: "You are about to remove verification from",
        helper: "This will remove the account's verified flag without changing its active/suspended state.",
        confirmLabel: "Revoke Verification",
        submittingLabel: "Updating...",
        icon: Shield,
        headerClassName: "border-border bg-muted/40 text-foreground",
        actionClassName: "bg-foreground hover:bg-foreground/90 text-background",
        requiresReason: false,
    },
};
