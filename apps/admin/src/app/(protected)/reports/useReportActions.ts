"use client";
import { useCallback } from "react";
import { normalizeModerationAd } from "@/components/moderation/normalizeModerationAd";
import type { ModerationItem } from "@/components/moderation/moderationTypes";
import { fetchAdminAdDetail } from "@/lib/api/moderation";
import { type ReportQueueItem } from "@/hooks/useModerationReports";
import { REPORT_STATUS } from "@esparex/contracts";
import { useReportQueue } from './useReportQueue';

export function useReportActions(reportQueueState: ReturnType<typeof useReportQueue>) {
    const {
        updateReportStatus, resolveReportAction, viewItem, setViewItem, setViewAd, setViewLoading,
        setViewError, setIsViewOpen,
    } = reportQueueState;

    const handleOpenView = useCallback(async (item: ReportQueueItem) => {
        setViewItem(item);
        setIsViewOpen(true);
        setViewLoading(true);
        setViewError("");
        setViewAd(null);

        try {
            const rawListing = await fetchAdminAdDetail(item.id);
            const normalized = normalizeModerationAd(rawListing);
            setViewAd(normalized);
        } catch (detailErr) {
            if (item.ad?.title) {
                const fallbackAd: ModerationItem = {
                    id: item.id,
                    title: item.ad.title,
                    description: "Archived or deleted listing. Details taken from report snapshot.",
                    price: 0,
                    currency: "INR",
                    categoryName: "General",
                    status: (item.ad.status as ModerationItem["status"]) || "rejected",
                    images: [],
                    sellerName: "Unknown",
                    sellerId: item.ad.sellerId,
                    createdAt: item.reportedAt || new Date().toISOString(),
                    isDeleted: true,
                    reportCount: item.reportCount,
                    fraudScore: 0,
                };
                setViewAd(fallbackAd);
                setViewError("Listing details could not be retrieved from active catalog (listing may be archived or removed). Report snapshot is shown.");
            } else {
                setViewError(detailErr instanceof Error ? detailErr.message : "Failed to load listing details");
            }
        } finally {
            setViewLoading(false);
        }
    }, [setIsViewOpen, setViewAd, setViewError, setViewItem, setViewLoading]);

    const handleTakeDownAndResolve = useCallback(async (item: ReportQueueItem) => {
        const res = await resolveReportAction(item.reportId, "take_down");
        if (res.success) {
            setIsViewOpen(false);
        }
    }, [setIsViewOpen, resolveReportAction]);

    const handleDismiss = useCallback(async (item: ReportQueueItem) => {
        const res = await resolveReportAction(item.reportId, "dismiss");
        if (res.success) {
            setIsViewOpen(false);
        }
    }, [setIsViewOpen, resolveReportAction]);

    const handleReview = useCallback(async (item: ReportQueueItem) => {
        const res = await updateReportStatus(item.reportId, REPORT_STATUS.REVIEWED);
        if (res.success && viewItem?.reportId === item.reportId) {
            setViewItem((prev) => (prev ? { ...prev, status: REPORT_STATUS.REVIEWED } : null));
        }
    }, [setViewItem, updateReportStatus, viewItem?.reportId]);

    return { handleOpenView, handleTakeDownAndResolve, handleDismiss, handleReview };
}
