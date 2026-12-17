"use client";
import { useMemo } from "react";
import { ShieldAlert, type ColumnDef } from "@esparex/ui";
import type { ModerationStatus } from "@/components/moderation/moderationTypes";
import { MODERATION_STATUS_BADGES, MODERATION_STATUS_LABELS } from "@/components/moderation/moderationStatus";
import { type ReportQueueItem } from "@/hooks/useModerationReports";
import { LIFECYCLE_STATUS } from "@esparex/contracts";
import { formatAppDateTime } from "@esparex/shared";
import { useReportQueue } from './useReportQueue';
import { useReportActions } from './useReportActions';
import { renderReportMenu } from './RenderReportMenu';

export function useReportColumns(reportQueueState: ReturnType<typeof useReportQueue>, reportActionsState: ReturnType<typeof useReportActions>) {
    const { router, isMutating } = reportQueueState;
    const { handleOpenView, handleTakeDownAndResolve, handleDismiss, handleReview } = reportActionsState;

    const columns = useMemo<ColumnDef<ReportQueueItem>[]>(
        () => [
            {
                header: "Listing",
                cell: (item) => (
                    <div className="space-y-1">
                        <button
                            type="button"
                            onClick={() => void handleOpenView(item)}
                            className="text-left font-semibold text-foreground hover:text-primary hover:underline transition-colors block cursor-pointer"
                        >
                            {item.ad?.title || "Unknown listing"}
                        </button>
                        <div className="text-tiny font-mono text-foreground-subtle">{item.id}</div>
                    </div>
                ),
            },
            {
                header: "Ad Status",
                cell: (item) => {
                    const rawStatus = item.ad?.status?.toLowerCase();
                    const normalizedStatus: ModerationStatus =
                        rawStatus === "active" || rawStatus === "approved" || rawStatus === "published"
                            ? (LIFECYCLE_STATUS.LIVE as ModerationStatus)
                            : (rawStatus as ModerationStatus);

                    const badgeClass = normalizedStatus && MODERATION_STATUS_BADGES[normalizedStatus];
                    const label =
                        (normalizedStatus && MODERATION_STATUS_LABELS[normalizedStatus]) ||
                        (item.ad?.status ? item.ad.status : "Archived");

                    return (
                        <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-tiny font-semibold uppercase tracking-wider ${
                                badgeClass || "border-border bg-muted text-foreground-secondary"
                            }`}
                        >
                            {label}
                        </span>
                    );
                },
            },
            {
                header: "Reason",
                cell: (item) => (
                    <div className="space-y-1">
                        <div className="text-body font-medium text-foreground-secondary">{item.reason}</div>
                        {item.isAutoHidden ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-tiny font-semibold text-warning">
                                <ShieldAlert size={10} /> Auto-hidden
                            </span>
                        ) : null}
                    </div>
                ),
            },
            {
                header: "Report Status",
                cell: (item) => (
                    <div className="space-y-1">
                        <span className="inline-flex rounded-full bg-muted px-2 py-1 text-tiny font-bold uppercase tracking-[0.12em] text-foreground-secondary">
                            {item.status}
                        </span>
                        <div className="text-caption text-foreground-subtle">{item.reportCount} reports</div>
                    </div>
                ),
            },
            {
                header: "Reported",
                cell: (item) => (
                    <div className="text-caption text-foreground-tertiary">
                        {item.reportedAt ? formatAppDateTime(item.reportedAt) : "Unknown"}
                    </div>
                ),
            },
            renderReportMenu({ router, isMutating }, { handleOpenView, handleTakeDownAndResolve, handleDismiss, handleReview }),
        ],
        [handleDismiss, handleOpenView, handleReview, handleTakeDownAndResolve, isMutating, router]
    );

    return { columns };
}
