import { AdminSmartAlertsEnvelopeSchema, SmartAlertLogsEnvelopeSchema, type AdminSmartAlertFilters } from "@esparex/contracts";
import { adminFetch } from "./adminClient";
import { buildQueryString } from "./queryParams";
import { ADMIN_ROUTES } from "./routes";

export async function fetchSmartAlerts(view: 'logs' | 'management', filters: AdminSmartAlertFilters, signal: AbortSignal) {
    const query = buildQueryString({ ...filters, q: filters.q?.trim() });
    const route = view === 'logs' ? ADMIN_ROUTES.SMART_ALERT_LOGS : ADMIN_ROUTES.SMART_ALERTS;
    const response = await adminFetch<unknown>(`${route}?${query}`, { signal });
    return view === 'logs'
        ? { view, ...SmartAlertLogsEnvelopeSchema.parse(response).data } as const
        : { view, ...AdminSmartAlertsEnvelopeSchema.parse(response).data } as const;
}

export async function deleteSmartAlert(id: string) {
    await adminFetch(`${ADMIN_ROUTES.SMART_ALERTS}/${id}`, { method: "DELETE" });
}

export async function bulkResendAlertWarnings(ids: string[]): Promise<void> {
    await adminFetch(ADMIN_ROUTES.SMART_ALERT_BULK_RESEND_WARNINGS, {
        method: "POST",
        body: { ids },
    });
}
