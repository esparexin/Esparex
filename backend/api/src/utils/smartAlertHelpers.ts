import { Request } from 'express';
import { AppError, normalizeLocationResponse, optionalDocumentField, serializeDoc } from '@esparex/core';
import { SmartAlertRecordSchema } from '@esparex/contracts';

export const getErrorMessage = (error: unknown): string =>
    error instanceof Error ? error.message : 'Unexpected error';

type SerializedSmartAlert = {
    criteria?: Record<string, unknown>;
    coordinates?: unknown;
} & Record<string, unknown>;

export const getRequiredAlertId = (req: Request): string => {
    const id = req.params.id;
    if (typeof id !== 'string' || !id.trim()) {
        throw new AppError('Invalid alert ID', 400, 'INVALID_ALERT_ID');
    }
    return id;
};

export const toAlertContract = (alert: unknown) => {
    const serialized = serializeDoc(alert) as SerializedSmartAlert;
    const serializedCriteria = (serialized.criteria ?? {});
    const location = normalizeLocationResponse({
        locationId: serializedCriteria.locationId,
        display: serializedCriteria.location,
        city: serializedCriteria.location,
        coordinates: serialized.coordinates
    });

    return SmartAlertRecordSchema.parse({
        ...serialized,
        name: optionalDocumentField(serialized.name),
        isActive: optionalDocumentField(serialized.isActive),
        active: optionalDocumentField(serialized.active),
        frequency: optionalDocumentField(serialized.frequency),
        radiusKm: optionalDocumentField(serialized.radiusKm),
        notificationChannels: optionalDocumentField(serialized.notificationChannels),
        createdAt: optionalDocumentField(serialized.createdAt),
        lastMatch: optionalDocumentField(serialized.lastMatch),
        totalMatches: optionalDocumentField(serialized.totalMatches),
        coordinates: location?.coordinates || serialized.coordinates,
        location: location || undefined,
        criteria: {
            ...serializedCriteria,
            keywords: optionalDocumentField(serializedCriteria.keywords),
            category: optionalDocumentField(serializedCriteria.category),
            brand: optionalDocumentField(serializedCriteria.brand),
            model: optionalDocumentField(serializedCriteria.model),
            radiusKm: optionalDocumentField(serializedCriteria.radiusKm),
            minPrice: optionalDocumentField(serializedCriteria.minPrice),
            maxPrice: optionalDocumentField(serializedCriteria.maxPrice),
            location: location?.display || optionalDocumentField(serializedCriteria.location),
            locationId: location?.id || serializedCriteria.locationId
        }
    });
};
