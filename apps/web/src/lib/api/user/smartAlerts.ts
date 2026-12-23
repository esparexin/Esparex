import { API_ROUTES } from "@esparex/shared";
import { apiClient } from "@/lib/api/client";
import {
  SmartAlertListEnvelopeSchema, SmartAlertMutationEnvelopeSchema, SmartAlertDeleteEnvelopeSchema,
  type SmartAlertRecord as SmartAlert, SMART_ALERT_MATCH_PAGE, SmartAlertMatchesEnvelopeSchema, SmartAlertMatchesResponseSchema,
  SmartAlertQuotaEnvelopeSchema, SmartAlertQuotaSchema,
  type FetchSmartAlertMatchesParams, type FetchSmartAlertMatchesResponse,
  type SmartAlertCreatePayload, type SmartAlertUpdatePayload, type SmartAlertQuotaDTO,
} from "@esparex/contracts";

function withAlertId(raw: unknown) {
  if (!raw || typeof raw !== "object" || !("_id" in raw)) return raw;
  return { ...raw, id: ("id" in raw ? raw.id : undefined) ?? raw._id };
}

function normalizeSmartAlert(response: unknown): SmartAlert | null {
  const envelope = response && typeof response === "object" && ("data" in response || "success" in response)
    ? response : { success: true, data: response };
  if (!("data" in envelope)) return null;
  const result = SmartAlertMutationEnvelopeSchema.safeParse({ ...envelope, data: withAlertId(envelope.data) });
  return result.data?.data ?? null;
}

function normalizeSmartAlertList(raw: unknown) {
  const envelope = Array.isArray(raw) || raw == null ? { success: true, data: raw ?? [] } : raw;
  if (envelope && typeof envelope === "object" && "data" in envelope && Array.isArray(envelope.data)) {
    return SmartAlertListEnvelopeSchema.parse({ ...envelope, data: envelope.data.map(withAlertId) });
  }
  return SmartAlertListEnvelopeSchema.parse(envelope);
}

export interface SmartAlertsResponse {
  alerts: SmartAlert[];
  quota: SmartAlertQuotaDTO | null;
}

export const fetchSmartAlerts = async (): Promise<SmartAlert[]> => {
  const response = await apiClient.get<unknown>(API_ROUTES.USER.SMART_ALERTS);
  return normalizeSmartAlertList(response).data;
};

export const fetchSmartAlertsWithQuota = async (): Promise<SmartAlertsResponse> => {
  const response = await apiClient.get<unknown>(API_ROUTES.USER.SMART_ALERTS);
  const { data: alerts, quota } = normalizeSmartAlertList(response);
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
  return normalizeSmartAlert(response);
};

export const updateSmartAlert = async (
  id: string,
  payload: SmartAlertUpdatePayload
): Promise<SmartAlert | null> => {
  const response = await apiClient.patch<unknown>(API_ROUTES.USER.SMART_ALERT_DETAIL(id), payload);
  return normalizeSmartAlert(response);
};

export const deleteSmartAlert = async (id: string): Promise<void> => {
  const response = await apiClient.delete(API_ROUTES.USER.SMART_ALERT_DETAIL(id));
  // Older successful deletions returned an explicit null receipt.
  SmartAlertDeleteEnvelopeSchema.extend({ data: SmartAlertDeleteEnvelopeSchema.shape.data.nullable() }).parse(response);
};

export const toggleSmartAlertStatus = async (
  smartAlertId: string
): Promise<SmartAlert | null> => {
  const response = await apiClient.patch<unknown>(
    API_ROUTES.USER.SMART_ALERT_TOGGLE_STATUS(smartAlertId)
  );
  return normalizeSmartAlert(response);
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
