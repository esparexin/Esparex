import type { EntitlementStatus } from '@esparex/contracts';
import { walletPaidAlerts } from '@esparex/shared';

type Snapshot = Record<string, unknown>;

export function resolveDashboardCredits(freeAlertSlotsBase: number, userWallet?: Snapshot, entitlements?: Snapshot[]) {
  const nowTime = Date.now();
  const isEntitlementActive = (e: Record<string, unknown>): boolean => {
    if (e.type === 'AD_POSTING' || e.type === 'SMART_ALERT_SLOT') {
      if (e.sourceType !== 'PURCHASED_PACK' || e.status !== 'ACTIVE' ||
          !(new Date(e.startsAt instanceof Date ? e.startsAt : String(e.startsAt)).getTime() <= nowTime)) return false;
      return typeof e.remaining === 'number' && e.remaining > 0 &&
        (e.expiresAt == null || new Date(e.expiresAt instanceof Date ? e.expiresAt : String(e.expiresAt)).getTime() >= nowTime);
    }
    const rawStatus = ((e.status as string) || 'ACTIVE').toUpperCase();
    if (['EXPIRED', 'EXHAUSTED', 'CONSUMED', 'REVOKED'].includes(rawStatus)) return false;
    const remaining = typeof e.remaining === 'number' ? e.remaining : 0;
    if (remaining <= 0) return false;
    if (e.expiresAt) {
      return new Date(String(e.expiresAt)).getTime() >= nowTime;
    }
    if (typeof e.planDurationDays === 'number' && e.planDurationDays > 0) {
      const startsAt = e.startsAt ? new Date(e.startsAt instanceof Date ? e.startsAt : String(e.startsAt)).getTime() : 0;
      return startsAt + (e.planDurationDays as number) * 24 * 60 * 60 * 1000 >= nowTime;
    }
    return true;
  };

  const hasEntitlementsList = Array.isArray(entitlements);

  const active = (entitlements ?? []).filter(isEntitlementActive);
  const balance = (...types: string[]) => active.reduce(
    (sum, entry) => types.includes(entry.type as string) ? sum + ((entry.remaining as number) || 0) : sum,
    0,
  );
  const activeSmartAlertEntitlements = balance('SMART_ALERT_SLOT');

  // Per ADR-001 & SSOT: Entitlements are authoritative for active balances.
  const spotlightCredits = hasEntitlementsList ? balance('SPOTLIGHT_CAT', 'SPOTLIGHT_HP') : ((userWallet?.spotlightCredits as number) || 0);
  const topAdCredits = hasEntitlementsList ? balance('PUSH_TO_TOP') : ((userWallet?.boostCredits as number) || 0);
  const paidAdCredits = hasEntitlementsList ? balance('AD_POSTING') : ((userWallet?.adCredits as number) || 0);
  const paidAlertSlots = hasEntitlementsList ? activeSmartAlertEntitlements : walletPaidAlerts(userWallet?.smartAlertSlots);

  return {
    paidAdCredits,
    spotlightCredits,
    topAdCredits,
    smartAlertSlots: freeAlertSlotsBase + paidAlertSlots,
    freeAlertSlotsBase,
    paidAlertSlots,
  };
}

export function evaluateCreditPack(ent: Snapshot, nowTime: number) {
  const startsAt = ent.startsAt ? new Date(String(ent.startsAt)) : new Date();

  let resolvedExpiry: Date | null;
  if (ent.expiresAt) {
    resolvedExpiry = new Date(ent.expiresAt instanceof Date ? ent.expiresAt : String(ent.expiresAt));
  } else if (ent.expiresAt === null || ent.type === 'AD_POSTING' || ent.type === 'SMART_ALERT_SLOT') {
    resolvedExpiry = null;
  } else if (typeof ent.planDurationDays === 'number' && ent.planDurationDays > 0) {
    resolvedExpiry = new Date(startsAt.getTime() + ent.planDurationDays * 24 * 60 * 60 * 1000);
  } else {
    resolvedExpiry = new Date(startsAt.getTime() + 30 * 24 * 60 * 60 * 1000);
  }

  const rawRemaining = typeof ent.remaining === 'number' ? ent.remaining : 0;
  const isExpired = resolvedExpiry !== null && resolvedExpiry.getTime() < nowTime;
  const rawStatus = ((ent.status as string) || 'ACTIVE').toUpperCase();
  let status: EntitlementStatus;
  if (rawStatus === 'EXHAUSTED' || rawStatus === 'CONSUMED' || rawRemaining === 0) {
    status = 'EXHAUSTED';
  } else if (isExpired || rawStatus === 'EXPIRED') {
    status = 'EXPIRED';
  } else {
    status = 'ACTIVE';
  }

  // Canonical SSOT: When a pack is expired, its available remaining balance is strictly 0.
  const remaining = status === 'EXPIRED' ? 0 : rawRemaining;

  return { startsAt, resolvedExpiry, status, remaining };
}
