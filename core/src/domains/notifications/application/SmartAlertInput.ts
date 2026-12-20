import { resolveMasterDataIds } from '../../../utils/masterDataResolver';
import { AppError } from '../../../shared-kernel/errors/AppError';
import { GOVERNANCE, MS_IN_DAY } from '../../../config/constants';
import { sanitizeMongoObjectId } from '@esparex/shared';
import { normalizeCoordinates, normalizeLocation } from "../../location/application/LocationNormalizer";
import type { SmartAlertCriteriaPayload, SmartAlertPayload } from '@esparex/contracts';

export const SMART_ALERT_MUTABLE_FIELDS = [
    'criteria',
    'frequency',
    'name',
    'coordinates',
    'radiusKm',
    'notificationChannels',
] as const;

export const buildAlertExpiry = () =>
    new Date(Date.now() + GOVERNANCE.SMART_ALERT.EXPIRY_DAYS * MS_IN_DAY);

export const pickMutableFields = (body: Record<string, unknown>): SmartAlertPayload => {
    const safeBody: SmartAlertPayload = {};
    const mutableSafeBody = safeBody as Record<string, unknown>;

    SMART_ALERT_MUTABLE_FIELDS.forEach((field) => {
        if (body[field] !== undefined) {
            mutableSafeBody[field] = body[field];
        }
    });

    return safeBody;
};

export const normalizeSmartAlertLocationPayload = async (
    payload: SmartAlertPayload
) => {
    const criteria = payload.criteria && typeof payload.criteria === 'object'
        ? { ...payload.criteria }
        : {};

    const rawLocId = (criteria as Record<string, unknown>).locationId;
    const sanitizedLocId = sanitizeMongoObjectId(rawLocId);

    const normalized = await normalizeLocation({
        locationId: sanitizedLocId,
        city: (criteria as Record<string, unknown>).location,
        state: (criteria as Record<string, unknown>).state,
        display: (criteria as Record<string, unknown>).location,
        coordinates: payload.coordinates,
    });

    const explicitCoords = normalizeCoordinates(payload.coordinates);
    const effectiveCoords = explicitCoords || normalized?.coordinates;

    if (!effectiveCoords || (effectiveCoords.coordinates[0] === 0 && effectiveCoords.coordinates[1] === 0)) {
        throw new AppError('Valid map coordinates are required for Smart Alerts.', 400, 'INVALID_COORDINATES');
    }

    payload.coordinates = effectiveCoords;
    (criteria as Record<string, unknown>).coordinates = payload.coordinates;

    if (normalized?.locationId) {
        (criteria as Record<string, unknown>).locationId = normalized.locationId;
    } else if (sanitizedLocId) {
        (criteria as Record<string, unknown>).locationId = sanitizedLocId;
    } else {
        delete (criteria as Record<string, unknown>).locationId;
    }

    if (normalized?.display && normalized.display !== 'Unknown Location') {
        (criteria as Record<string, unknown>).location = normalized.display;
    }

    payload.criteria = criteria;
};

export const resolveSmartAlertCriteriaIds = async (criteria?: SmartAlertCriteriaPayload) => {
    if (!criteria) return;

    const resIds = await resolveMasterDataIds({
        category: criteria.category,
        brand: criteria.brand,
        model: criteria.model,
    });

    if (resIds.categoryId) criteria.categoryId = resIds.categoryId;
    if (resIds.brandId) criteria.brandId = resIds.brandId;
    if (resIds.modelId) criteria.modelId = resIds.modelId;
};
