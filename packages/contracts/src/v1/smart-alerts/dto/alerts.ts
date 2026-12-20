import { z } from 'zod';
import { responseTimestampSchema } from '../../common/dto/api';
import { smartAlertFrequencySchema } from '../schema/smartAlert.schema';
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

// Stored alerts can predate current form constraints. Never apply input defaults to reads.
export const SmartAlertRecordSchema = z.looseObject({
    id: z.string().min(1),
    name: z.string().optional(),
    isActive: z.boolean().optional(),
    active: z.boolean().optional(),
    frequency: smartAlertFrequencySchema.optional(),
    radiusKm: z.number().optional(),
    notificationChannels: z.array(z.string()).optional(),
    createdAt: responseTimestampSchema.optional(),
    lastMatch: z.string().optional(),
    totalMatches: z.number().optional(),
    criteria: z.looseObject({
        keywords: z.string().optional(),
        category: z.string().optional(),
        brand: z.string().optional(),
        model: z.string().optional(),
        location: z.string().optional(),
        locationId: z.string().nullable().optional(),
        radiusKm: z.number().optional(),
        minPrice: z.number().optional(),
        maxPrice: z.number().optional(),
    }).optional(),
});

export type SmartAlertRecord = z.infer<typeof SmartAlertRecordSchema>;
