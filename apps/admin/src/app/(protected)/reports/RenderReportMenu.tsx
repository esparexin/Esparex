"use client";
import { AlertCircle, CheckCircle2, ExternalLink, Eye, XCircle, type ColumnDef } from "@esparex/ui";
import { AdminActionMenu } from "@/components/layout/AdminActionMenu";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import { type ReportQueueItem } from "@/hooks/useModerationReports";
import { REPORT_STATUS } from "@esparex/contracts";
import { useReportQueue } from './useReportQueue';
import { useReportActions } from './useReportActions';

export function renderReportMenu(reportQueueState: Pick<ReturnType<typeof useReportQueue>, "router" | "isMutating">, reportActionsState: Pick<ReturnType<typeof useReportActions>, "handleOpenView" | "handleTakeDownAndResolve" | "handleDismiss" | "handleReview">): ColumnDef<ReportQueueItem> {
    const { router, isMutating } = reportQueueState;
    const { handleOpenView, handleTakeDownAndResolve, handleDismiss, handleReview } = reportActionsState;
    return (
        {
            header: "Actions",
            cell: (item) => (
                <div className="flex items-center justify-end gap-1.5">
                    <button
                        type="button"
                        onClick={() => void handleOpenView(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-white px-2.5 py-1.5 text-caption font-semibold text-foreground-secondary hover:bg-muted hover:text-foreground transition-colors shadow-sm"
                        aria-label={`View ad ${item.ad?.title || item.id}`}
                    >
                        <Eye size={14} />
                        <span>View</span>
                    </button>
                    <AdminActionMenu
                        items={[
                            {
                                label: "View & Validate",
                                icon: Eye,
                                onClick: () => void handleOpenView(item),
                            },
                            {
                                label: "Inspect in Catalog",
                                icon: ExternalLink,
                                onClick: () => router.push(ADMIN_UI_ROUTES.ads({ status: "all", q: item.ad?.title || item.id })),
                            },
                            ...(item.status === REPORT_STATUS.OPEN || item.status === REPORT_STATUS.PENDING
                                ? [{
                                    label: "Mark Reviewed",
                                    icon: AlertCircle,
                                    onClick: () => void handleReview(item),
                                    disabled: isMutating,
                                  }]
                                : []),
                            ...(item.status !== REPORT_STATUS.RESOLVED
                                ? [{
                                    label: "Take Down & Resolve",
                                    icon: CheckCircle2,
                                    onClick: () => void handleTakeDownAndResolve(item),
                                    disabled: isMutating,
                                  }]
                                : []),
                            ...(item.status !== REPORT_STATUS.DISMISSED
                                ? [{
                                    label: "Dismiss Report",
                                    icon: XCircle,
                                    onClick: () => void handleDismiss(item),
                                    variant: "danger" as const,
                                    disabled: isMutating,
                                  }]
                                : []),
                        ]}
                    />
                </div>
            ),
        }
    );
}
