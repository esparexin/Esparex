import { API_ROUTES } from "@esparex/shared";
import { apiClient } from "@/lib/api/client";
import type { SmartAlert } from "@/hooks/useSmartAlerts";
import {
  SMART_ALERT_MATCH_PAGE, SmartAlertMatchesEnvelopeSchema, SmartAlertMatchesResponseSchema,
  SmartAlertQuotaEnvelopeSchema, SmartAlertQuotaSchema,
  type FetchSmartAlertMatchesParams, type FetchSmartAlertMatchesResponse,
  type SmartAlertCreatePayload, type SmartAlertQuotaDTO,
} from "@esparex/contracts";

const normalizeSmartAlert = (raw: unknown): SmartAlert | null => {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = String(r.id ?? r._id ?? "");
  if (!id) return null;
  return { id, ...r } as SmartAlert;
};

const normalizeSmartAlertList = (raw: unknown): SmartAlert[] => {
  if (Array.isArray(raw)) return raw.map(normalizeSmartAlert).filter(Boolean) as SmartAlert[];
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    if (Array.isArray(r.data)) return r.data.map(normalizeSmartAlert).filter(Boolean) as SmartAlert[];
  }
  return [];
};

export interface SmartAlertsResponse {
  alerts: SmartAlert[];
  quota: SmartAlertQuotaDTO | null;
}

export const fetchSmartAlerts = async (): Promise<SmartAlert[]> => {
  const response = await apiClient.get<unknown>(API_ROUTES.USER.SMART_ALERTS);
  return normalizeSmartAlertList(response);
};

export const fetchSmartAlertsWithQuota = async (): Promise<SmartAlertsResponse> => {
  const response = await apiClient.get<unknown>(API_ROUTES.USER.SMART_ALERTS);
  const alerts = normalizeSmartAlertList(response);
  const quota = response && typeof response === "object" && "quota" in response
    ? SmartAlertQuotaSchema.safeParse(response.quota).data
    : undefined;
  return { alerts, quota: quota ?? null };
};

export const fetchSmartAlertQuota = async (): Promise<SmartAlertQuotaDTO | null> => {
  try {
    const response = await apiClient.get<unknown>(API_ROUTES.USER.SMART_ALERTS_QUOTA);
    if (response && typeof response === "object" && "data" in response) {
      return SmartAlertQuotaEnvelopeSchema.parse(response).data;
    }
    return SmartAlertQuotaSchema.parse(response);
  } catch {
    return null;
  }
};

export const createSmartAlert = async (
  payload: SmartAlertCreatePayload
): Promise<SmartAlert | null> => {
  const response = await apiClient.post<unknown>(API_ROUTES.USER.SMART_ALERTS, payload);
  const data = (response as Record<string, unknown>)?.data ?? response;
  return normalizeSmartAlert(data);
};

export const updateSmartAlert = async (
  id: string,
  payload: Partial<SmartAlertCreatePayload>
): Promise<SmartAlert | null> => {
  const response = await apiClient.patch<unknown>(API_ROUTES.USER.SMART_ALERT_DETAIL(id), payload);
  const data = (response as Record<string, unknown>)?.data ?? response;
  return normalizeSmartAlert(data);
};

export const deleteSmartAlert = async (id: string): Promise<void> => {
  await apiClient.delete(API_ROUTES.USER.SMART_ALERT_DETAIL(id));
};

export const toggleSmartAlertStatus = async (
  smartAlertId: string
): Promise<SmartAlert | null> => {
  const response = await apiClient.patch<unknown>(
    API_ROUTES.USER.SMART_ALERT_TOGGLE_STATUS(smartAlertId)
  );
  const data = (response as Record<string, unknown>)?.data ?? response;
  return normalizeSmartAlert(data);
};

export type { FetchSmartAlertMatchesParams, FetchSmartAlertMatchesResponse };

export const fetchSmartAlertMatches = async (
  params: FetchSmartAlertMatchesParams = {}
): Promise<FetchSmartAlertMatchesResponse> => {
  const queryParams: Record<string, string | number> = {};
  if (params.page !== undefined) queryParams.page = params.page;
  if (params.limit !== undefined) queryParams.limit = params.limit;
  if (params.alertId) queryParams.alertId = params.alertId;

  const response = await apiClient.get<unknown>(API_ROUTES.USER.SMART_ALERTS_MATCHES, { params: queryParams });
  if (response == null) {
    const { page, limit } = SMART_ALERT_MATCH_PAGE;
    return { matches: [], total: 0, page, limit, totalPages: 1 };
  }
  return typeof response === "object" && "data" in response
    ? SmartAlertMatchesEnvelopeSchema.parse(response).data
    : SmartAlertMatchesResponseSchema.parse(response);
};
