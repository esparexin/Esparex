import { LocationResultSchema, type Location } from "@esparex/contracts";
import { LocationFacade } from "@esparex/shared";
import { appLocationSchema } from "@/schemas/location.schema";
import { DEFAULT_APP_LOCATION, type AppLocation } from "@/types/location";
import logger from "@/lib/logger";

const TTL_MANUAL_MS = 30 * 24 * 60 * 60 * 1000;
const TTL_AUTO_MS = 7 * 24 * 60 * 60 * 1000;

export function parseStoredAppLocation(
    raw: string | null,
    now = Date.now()
): AppLocation | null {
    if (!raw) return null;

    try {
        const parsedJson = JSON.parse(raw);
        // All India has no city or state. Restore only the canonical default, never stored coordinates.
        if (parsedJson?.source === DEFAULT_APP_LOCATION.source && parsedJson.city === "" && parsedJson.state === "") {
            const age = now - parsedJson.detectedAt;
            return Number.isFinite(parsedJson.detectedAt) && age >= 0 && age <= TTL_MANUAL_MS ? DEFAULT_APP_LOCATION : null;
        }
        const parsed = appLocationSchema.safeParse(parsedJson);
        if (!parsed.success) {
            logger.warn("Stale location data cleared from storage", { error: parsed.error.flatten() });
            return null;
        }

        const stored = parsed.data as AppLocation & { detectedAt?: number };
        const ttl = stored.source === "manual" ? TTL_MANUAL_MS : TTL_AUTO_MS;
        const age = now - (stored.detectedAt ?? 0);

        if (age > ttl) {
            return null;
        }

        return stored;
    } catch {
        return null;
    }
}

const RECENT_KEY = "esparex_recent_locations";
const RECENT_LIMIT = 5;
const recentEntry = LocationResultSchema.extend({
    detectedAt: appLocationSchema.shape.detectedAt.unwrap(),
}).refine(loc => loc.isActive && loc.verificationStatus !== "rejected");

export function readRecentLocations(now = Date.now()) {
    const seen = new Set<string>();
    try {
        const raw: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
        if (!Array.isArray(raw)) return [];
        return raw.slice(0, RECENT_LIMIT).flatMap(value => {
            const parsed = recentEntry.safeParse(value);
            if (!parsed.success) return [];
            const loc = parsed.data;
            const id = LocationFacade.resolveId(loc);
            if (!id || seen.has(id) || loc.detectedAt > now || now - loc.detectedAt > TTL_MANUAL_MS) return [];
            seen.add(id);
            return [loc];
        });
    } catch {
        return [];
    }
}

export function rememberLocation(location: Location, now = Date.now()) {
    const entry = recentEntry.safeParse({ ...location, detectedAt: now });
    const id = LocationFacade.resolveId(location);
    if (!entry.success || !id) return;
    const others = readRecentLocations(now).filter(item => LocationFacade.resolveId(item) !== id);
    try {
        localStorage.setItem(RECENT_KEY, JSON.stringify([entry.data, ...others].slice(0, RECENT_LIMIT)));
    } catch {
        // History is optional when storage is full.
    }
}

export function clearRecentLocations() {
    localStorage.removeItem(RECENT_KEY);
}
