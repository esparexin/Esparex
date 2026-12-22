import type { SmartAlertRecord } from "@esparex/contracts";
import { sanitizeMongoObjectId } from "@esparex/shared";
import type { SmartAlertListItem, SmartAlertFieldErrors, SmartAlertFormData } from "@/components/user/profile/types";

export type { SmartAlertRecord as SmartAlert } from "@esparex/contracts";

export const mapAlertToListItem = (alert: SmartAlertRecord): SmartAlertListItem => ({
    id: alert.id,
    criteria: alert.criteria,
    name: alert.name ?? "Smart Alert",
    keywords: alert.criteria?.keywords ?? "",
    category: alert.criteria?.category ?? "",
    location: alert.criteria?.location ?? "",
    locationId: sanitizeMongoObjectId(alert.criteria?.locationId),
    radiusKm: alert.radiusKm ?? alert.criteria?.radiusKm,
    lastMatch: alert.lastMatch,
    totalMatches: alert.totalMatches,
    active: alert.isActive ?? alert.active ?? true,
    notificationChannels: alert.notificationChannels,
    createdAt: alert.createdAt,
});

export const deriveSmartAlertName = (data: {
    category?: string;
    brand?: string;
    model?: string;
    keywords?: string;
    location?: string;
    radiusKm?: number;
}): string => {
    const parts: string[] = [];
    if (data.brand && data.model) {
        parts.push(`${data.brand} ${data.model}`);
    } else if (data.brand) {
        parts.push(data.brand);
    } else if (data.keywords?.trim()) {
        parts.push(data.keywords.trim());
    } else if (data.category?.trim()) {
        parts.push(data.category.trim());
    } else {
        parts.push("Smart Alert");
    }

    if (data.location?.trim()) {
        const radius = data.radiusKm ? ` (${data.radiusKm}km)` : "";
        parts.push(`in ${data.location.trim()}${radius}`);
    }

    return parts.join(" ");
};

export const createInitialSmartAlertForm = (): SmartAlertFormData => ({
    name: "",
    keywords: "",
    category: "",
    brand: "",
    model: "",
    location: "",
    locationId: null,
    radiusKm: 25,
    notificationChannels: ["push", "email"],
});

export const emptySmartAlertFieldErrors = (): SmartAlertFieldErrors => ({
    name: undefined,
    keywords: undefined,
    category: undefined,
    brand: undefined,
    model: undefined,
    location: undefined,
    radiusKm: undefined,
    notificationChannels: undefined,
} satisfies Record<keyof SmartAlertFieldErrors, undefined>);
