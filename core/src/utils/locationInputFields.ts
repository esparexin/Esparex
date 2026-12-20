import { hasValidCoordinateArray } from '@esparex/shared';
import { asString } from '../domains/location/application/LocationService.helpers';
import { toTitleCase } from './stringUtils';

export const extractCoordinates = (value: unknown): [number, number] => {
    if (
        value &&
        typeof value === 'object' &&
        (value as { type?: unknown }).type === 'Point' &&
        hasValidCoordinateArray((value as { coordinates?: unknown }).coordinates)
    ) {
        return [...(value as { coordinates: [number, number] }).coordinates];
    }

    if (
        value &&
        typeof value === 'object' &&
        'coordinates' in (value as Record<string, unknown>) &&
        hasValidCoordinateArray((value as { coordinates?: unknown }).coordinates)
    ) {
        return [...((value as { coordinates: [number, number] }).coordinates)];
    }

    throw new Error('Invalid coordinates');
};

export const normalizeAliases = (value: unknown): string[] => {
    if (!Array.isArray(value)) return [];
    return Array.from(
        new Set(
            value
                .map((entry) => toTitleCase(asString(entry)))
                .filter((entry): entry is string => Boolean(entry))
        )
    );
};
