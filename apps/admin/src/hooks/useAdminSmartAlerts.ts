import { useCallback, useEffect, useState } from "react";
import { bulkResendAlertWarnings, deleteSmartAlert, fetchSmartAlerts } from "@/lib/api/smartAlerts";
import { mapErrorToMessage } from "@/lib/mapErrorToMessage";
import { showAdminPopup } from "@/lib/popup/popupEvents";

type AlertPage = Awaited<ReturnType<typeof fetchSmartAlerts>>;

export function useAdminSmartAlerts({ view, page, q }: { view: AlertPage['view']; page: number; q?: string }) {
    const [data, setData] = useState<AlertPage>();
    const [isLoading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [revision, setRevision] = useState(0);
    const refresh = useCallback(() => setRevision(value => value + 1), []);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        setLoading(true);
        setError("");
        fetchSmartAlerts(view, { page, limit: 50, q }, signal)
            .then(result => {
                if (!signal.aborted) setData(result);
            })
            .catch(err => {
                if (!signal.aborted) setError(mapErrorToMessage(err, "Failed to load smart alerts"));
            })
            .finally(() => {
                if (!signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [view, page, q, revision]);

    const handleDeleteAlert = async (id: string) => {
        try {
            await deleteSmartAlert(id);
            showAdminPopup({ type: "success", title: "Success", message: "Alert deleted" });
            refresh();
        } catch {
            showAdminPopup({ type: "error", title: "Error", message: "Failed to delete alert" });
        }
    };

    const handleBulkResend = async (ids: string[]) => {
        try {
            await bulkResendAlertWarnings(ids);
            showAdminPopup({ type: "success", title: "Success", message: `Resent warnings for ${ids.length} alerts` });
            refresh();
        } catch {
            showAdminPopup({ type: "error", title: "Error", message: "Failed to resend warnings" });
        }
    };

    const current = data?.view === view ? data : undefined;
    return {
        logs: current?.view === 'logs' ? current.items : [],
        alerts: current?.view === 'management' ? current.items : [],
        items: current?.items ?? [],
        pagination: { pages: current?.pagination.totalPages ?? 0 },
        isLoading, error, refresh, handleDeleteAlert, handleBulkResend,
    };
}
