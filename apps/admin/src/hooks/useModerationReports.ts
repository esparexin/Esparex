import { useState, useCallback, useRef } from "react";
import { adminFetch } from "@/lib/api/adminClient";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { showAdminPopup } from "@/lib/popup/popupEvents";
import { type ReportQueueItem, normalizeReportItem } from './reportQueueItem';

export { type ReportQueueItem } from './reportQueueItem';
interface ReportFilters {
    status?: string;
    q?: string;
    adStatus?: string;
    page: number;
    limit: number;
}

export function useModerationReports() {
    const [items, setItems] = useState<ReportQueueItem[]>([]);
    const latest = useRef(0);
    const [loading, setLoading] = useState(true);
    const [isMutating, setIsMutating] = useState(false);
    const [error, setError] = useState("");
    const [pagination, setPagination] = useState({
        total: 0,
        pages: 1,
        limit: 20,
    });

    const fetchReports = useCallback(async (filters: ReportFilters) => {
        const request = ++latest.current;
        setLoading(true);
        setError("");

        try {
            const query = new URLSearchParams({
                page: String(filters.page),
                limit: String(filters.limit),
            });
            if (filters.status && filters.status !== "all") {
                query.set("status", filters.status);
            }
            if (filters.adStatus && filters.adStatus !== "all") {
                query.set("adStatus", filters.adStatus);
            }
            if (filters.q) {
                query.set("q", filters.q);
            }

            const response = await adminFetch<unknown>(`${ADMIN_ROUTES.REPORTS}?${query.toString()}`);
            if (request !== latest.current) return;
            const parsed = parseAdminResponse<Record<string, unknown>>(response);
            setItems(parsed.items.map(normalizeReportItem));
            setPagination({
                total: parsed.pagination?.total ?? parsed.items.length,
                pages: parsed.pagination?.pages ?? parsed.pagination?.totalPages ?? 1,
                limit: parsed.pagination?.limit ?? filters.limit,
            });
        } catch (fetchError) {
            if (request !== latest.current) return;
            const msg = fetchError instanceof Error ? fetchError.message : "Failed to load reports";
            setError(msg);
            showAdminPopup({ type: "error", title: "Error", message: msg });
        } finally {
            if (request === latest.current) setLoading(false);
        }
    }, []);

    const updateReportStatus = async (reportId: string, nextStatus: string) => {
        setIsMutating(true);
        try {
            await adminFetch(ADMIN_ROUTES.REPORT_STATUS(reportId), {
                method: "PATCH",
                body: { status: nextStatus },
            });
            showAdminPopup({ type: "success", title: "Success", message: `Report marked ${nextStatus}` });
            setItems((prev) =>
                prev.map((item) =>
                    item.reportId === reportId || item.id === reportId
                        ? { ...item, status: nextStatus }
                        : item
                )
            );
            return { success: true };
        } catch (mutationError) {
            const msg = mutationError instanceof Error ? mutationError.message : `Failed to update report status`;
            showAdminPopup({ type: "error", title: "Error", message: msg });
            return { success: false, error: msg };
        } finally {
            setIsMutating(false);
        }
    };

    const resolveReportAction = async (
        reportId: string,
        action: "take_down" | "dismiss" | "warn_user",
        note?: string
    ) => {
        setIsMutating(true);
        try {
            await adminFetch(ADMIN_ROUTES.REPORT_RESOLVE(reportId), {
                method: "PATCH",
                body: { action, note },
            });
            const nextStatus = action === "take_down" ? "resolved" : action === "dismiss" ? "dismissed" : "reviewed";
            showAdminPopup({
                type: "success",
                title: "Report Action Applied",
                message: action === "take_down" ? "Ad taken down and report resolved" : `Report marked ${nextStatus}`,
            });
            setItems((prev) =>
                prev.map((item) =>
                    item.reportId === reportId || item.id === reportId
                        ? { ...item, status: nextStatus }
                        : item
                )
            );
            return { success: true };
        } catch (mutationError) {
            const msg = mutationError instanceof Error ? mutationError.message : `Failed to resolve report`;
            showAdminPopup({ type: "error", title: "Error", message: msg });
            return { success: false, error: msg };
        } finally {
            setIsMutating(false);
        }
    };

    return {
        items,
        loading,
        isMutating,
        error,
        pagination,
        fetchReports,
        updateReportStatus,
        resolveReportAction,
    };
}
