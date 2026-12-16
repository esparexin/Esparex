import { hasValidCoordinateArray } from '@esparex/shared';
import { type GeoJSONPoint } from './UserDocument';

export const toUserGeoPoint = (value: unknown): GeoJSONPoint | undefined => {
  if (value === undefined) return undefined;

  if (Array.isArray(value)) {
    if (value.length !== 2) {
      return undefined; // Be resilient
    }
    if (!hasValidCoordinateArray(value)) {
      return undefined; // Be resilient
    }
    return { type: 'Point', coordinates: [Number(value[0]), Number(value[1])] };
  }

  if (typeof value === 'object') {
    const node = value as { type?: unknown; coordinates?: unknown };

    // Treat coordinates without an explicit geometry type as a point.
    const coords = node.coordinates || (Array.isArray(value) ? value : undefined);

    if (Array.isArray(coords) && coords.length === 2 && hasValidCoordinateArray(coords)) {
        return {
            type: 'Point',
            coordinates: [Number(coords[0]), Number(coords[1])]
        };
    }

    if (node.type !== 'Point') {
      return undefined; // Be resilient instead of throwing
    }
    if (!Array.isArray(node.coordinates) || node.coordinates.length !== 2) {
      return undefined;
    }
    return {
      type: 'Point',
      coordinates: [Number(node.coordinates[0]), Number(node.coordinates[1])],
    };
  }

  return undefined;
};

export const normalizeUserLocation = (value: unknown): unknown => {
  if (!value || typeof value !== 'object') return value;
  const location = value as Record<string, unknown>;

  try {
    if ('coordinates' in location) {
      const nextGeo = toUserGeoPoint(location.coordinates);
      if (!nextGeo) {
        delete location.coordinates;
      } else {
        location.coordinates = nextGeo;
      }
    }
  } catch {
    // Never crash normalization
    delete location.coordinates;
  }

  return location;
};
