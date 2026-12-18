"use client";
import { ViewAdModal } from "@/components/moderation/ViewAdModal";
import { useReportQueue } from './useReportQueue';
import { useReportActions } from './useReportActions';

export function renderReportDialog(reportQueueState: ReturnType<typeof useReportQueue>, reportActionsState: ReturnType<typeof useReportActions>) {
    const { viewItem, viewAd, viewLoading, viewError, isViewOpen, setIsViewOpen } = reportQueueState;
    const { handleTakeDownAndResolve, handleDismiss, handleReview } = reportActionsState;
    return (
        <ViewAdModal
            open={isViewOpen}
            ad={viewAd}
            loading={viewLoading}
            error={viewError}
            onClose={() => setIsViewOpen(false)}
            reportContext={
                viewItem
                    ? {
                          reportId: viewItem.reportId,
                          reason: viewItem.reason,
                          reportCount: viewItem.reportCount,
                          reportedAt: viewItem.reportedAt,
                          isAutoHidden: viewItem.isAutoHidden,
                          status: viewItem.status,
                          onTakeDown: () => handleTakeDownAndResolve(viewItem),
                          onDismiss: () => handleDismiss(viewItem),
                          onReview: () => handleReview(viewItem),
                      }
                    : undefined
            }
        />
    );
}
