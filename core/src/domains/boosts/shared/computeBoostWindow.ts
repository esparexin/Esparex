import { MS_IN_DAY } from '../../../config/constants';

export interface BoostWindow {
    startsAt: Date;
    endsAt: Date;
    effectiveDays: number;
}

/**
 * Computes boost/spotlight start/end dates bounded by the ad's expiry.
 * The window is CLAMPED to the ad expiry (never extended past it) — this is the
 * surviving semantic; the retired listings flow rejected instead of clamping.
 */
export function computeBoostWindow(
    adDoc: { expiresAt?: Date | string | null },
    durationDays: number,
    startsAt: Date = new Date()
): BoostWindow {
    const requestedMs = startsAt.getTime() + durationDays * MS_IN_DAY;
    const adExpiresMs = adDoc.expiresAt ? new Date(adDoc.expiresAt).getTime() : requestedMs;
    const effectiveMs = Math.min(requestedMs, adExpiresMs);
    const endsAt = new Date(effectiveMs);
    const effectiveDays = Math.max(1, Math.round((effectiveMs - startsAt.getTime()) / MS_IN_DAY));
    return { startsAt, endsAt, effectiveDays };
}
