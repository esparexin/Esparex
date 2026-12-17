import { PLATFORM_QUOTAS, type EntitlementStatus } from '@esparex/contracts';

type Snapshot = Record<string, unknown>;

export function resolveDashboardCredits(userWallet?: Snapshot, entitlements?: Snapshot[]) {
  const nowTime = Date.now();
  const isEntitlementActive = (e: Record<string, unknown>): boolean => {
    const rawStatus = ((e.status as string) || 'ACTIVE').toUpperCase();
    if (['EXPIRED', 'EXHAUSTED', 'CONSUMED', 'REVOKED'].includes(rawStatus)) return false;
    const remaining = typeof e.remaining === 'number' ? e.remaining : 0;
    if (remaining <= 0) return false;
    if (e.expiresAt) {
      return new Date(String(e.expiresAt)).getTime() >= nowTime;
    }
    if (typeof e.planDurationDays === 'number' && e.planDurationDays > 0) {
      const startsAt = e.startsAt ? new Date(String(e.startsAt)).getTime() : 0;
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
  const FREE_ALERT_BASE = PLATFORM_QUOTAS.FREE_SMART_ALERT_LIMIT; // base free slots per ADR-001 / UserWallet default
  const smartAlertSlots = hasEntitlementsList
    ? FREE_ALERT_BASE + activeSmartAlertEntitlements
    : ((userWallet?.smartAlertSlots as number | undefined) || FREE_ALERT_BASE);

  return {
    paidAdCredits,
    spotlightCredits,
    topAdCredits,
    smartAlertSlots,
    freeAlertSlotsBase: FREE_ALERT_BASE,
    paidAlertSlots: hasEntitlementsList ? activeSmartAlertEntitlements : Math.max(0, ((userWallet?.smartAlertSlots as number | undefined) || FREE_ALERT_BASE) - FREE_ALERT_BASE),
  };
}

export function evaluateCreditPack(ent: Snapshot, nowTime: number) {
  const startsAt = ent.startsAt ? new Date(String(ent.startsAt)) : new Date();

  let resolvedExpiry: Date;
  if (ent.expiresAt) {
    resolvedExpiry = new Date(String(ent.expiresAt));
  } else if (typeof ent.planDurationDays === 'number' && ent.planDurationDays > 0) {
    resolvedExpiry = new Date(startsAt.getTime() + ent.planDurationDays * 24 * 60 * 60 * 1000);
  } else {
    resolvedExpiry = new Date(startsAt.getTime() + 30 * 24 * 60 * 60 * 1000);
  }

  const rawRemaining = typeof ent.remaining === 'number' ? ent.remaining : 0;
  const isExpired = resolvedExpiry.getTime() < nowTime;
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
