/**
 * location.format.ts — Canonical location display formatting & sanitization SSOT.
 *
 * Owned by: @esparex/shared
 */
export const LABEL_CURRENT_LOCATION_CAPTURED = "Current location captured";

export const LABEL_CURRENT_LOCATION = "Current location";

const GENERIC_DETECTED_LOCATION_LABELS = new Set([
    LABEL_CURRENT_LOCATION.toLowerCase(),
    LABEL_CURRENT_LOCATION_CAPTURED.toLowerCase(),
    "approximate current location",
]);

const NEUTRAL_LOCATION_LABELS = new Set([
    "unknown",
    "select location",
]);

export function normalizeLocationText(value: string | null | undefined): string {
    if (!value) return "";

    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

export function isGenericLocationLabel(value: string | null | undefined): boolean {
    const normalized = normalizeLocationText(value).toLowerCase();
    return normalized ? GENERIC_DETECTED_LOCATION_LABELS.has(normalized) : false;
}

export function sanitizeLocationLabel(value: string | null | undefined): string | undefined {
    const normalized = normalizeLocationText(value);
    if (!normalized) return undefined;

    const lowered = normalized.toLowerCase();
    if (GENERIC_DETECTED_LOCATION_LABELS.has(lowered) || NEUTRAL_LOCATION_LABELS.has(lowered)) {
        return undefined;
    }

    return normalized;
}

export function isGenericDetectedLocation(location: {
    source?: string;
    formattedAddress?: string;
    display?: string;
    name?: string;
    city?: string;
} | null | undefined): boolean {
    if (!location) return false;
    if (location.source !== "auto" && location.source !== "ip") return false;

    return [
        location.formattedAddress,
        location.display,
        location.name,
        location.city,
    ].some((candidate) => isGenericLocationLabel(candidate));
}
