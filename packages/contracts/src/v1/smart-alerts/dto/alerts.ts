import type { SmartAlertMatchDTO, SmartAlertMatchesResponseDTO } from '../schema/smartAlert.schema';

export type SmartAlertMatchRecord = SmartAlertMatchDTO;
export interface FetchSmartAlertMatchesParams {
    page?: number;
    limit?: number;
    alertId?: string;
}

export type FetchSmartAlertMatchesResponse = SmartAlertMatchesResponseDTO;

export type SmartAlertCriteriaPayload = {
    keywords?: string;
    category?: string;
    brand?: string;
    model?: string;
    categoryId?: unknown;
    brandId?: unknown;
    modelId?: unknown;
    coordinates?: unknown;
} & Record<string, unknown>;

export type SmartAlertPayload = {
    criteria?: SmartAlertCriteriaPayload;
    frequency?: unknown;
    name?: unknown;
    coordinates?: unknown;
    radiusKm?: unknown;
    notificationChannels?: unknown;
} & Record<string, unknown>;
