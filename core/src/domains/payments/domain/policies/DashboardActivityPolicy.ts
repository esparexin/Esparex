import type { EntitlementType } from '@esparex/contracts';

export interface RawAdMetadata {
  _id?: unknown;
  title?: string;
  slug?: string;
  seoSlug?: string;
  status?: string;
  expiresAt?: Date | string;
  /** When the listing was originally created/posted by the user */
  createdAt?: Date | string;
}

type Snapshot = Record<string, unknown>;

export function distinctPromotions(boosts: Snapshot[]) {
  const seenEntityIds = new Set<string>();
  const uniqueBoosts: Record<string, unknown>[] = [];

  for (const boost of boosts) {
    const entityId = ((boost.entityId as { toString(): string } | undefined)?.toString() || (boost.adId as { toString(): string } | undefined)?.toString() || '').trim();
    if (entityId && seenEntityIds.has(entityId)) {
      continue;
    }
    if (entityId) {
      seenEntityIds.add(entityId);
    }
    uniqueBoosts.push(boost);
  }
  return uniqueBoosts;
}

export function evaluateCreditActivity({ tx, ad, txCreatedMs, now }: {
  tx: Snapshot;
  ad?: RawAdMetadata;
  txCreatedMs: number;
  now: number;
}) {
  let adStatus: string | undefined = undefined;
  let adExpiresAt: string | undefined = undefined;
  let adRemainingDays: number | undefined = undefined;

  if (ad) {
    const rawAdExpMs = ad.expiresAt ? new Date(String(ad.expiresAt)).getTime() : 0;
    const adExpMs = rawAdExpMs > 0 ? rawAdExpMs : (txCreatedMs + 30 * 24 * 60 * 60 * 1000);
    const isExpired = ad.status === 'expired' || adExpMs <= now;
    adStatus = isExpired ? 'expired' : ((ad.status as string) || 'active');
    adExpiresAt = new Date(adExpMs).toISOString();
    if (adExpMs > 0) {
      adRemainingDays = Math.max(0, Math.ceil((adExpMs - now) / (1000 * 60 * 60 * 24)));
    }
  }

  const reason = (tx.reason as string) || 'Credit Transaction';
  const reasonLower = reason.toLowerCase();
  const isSpotlight = reasonLower.includes('spotlight');
  const isPushToTop = reasonLower.includes('boost') || reasonLower.includes('top ad') || reasonLower.includes('push_to_top');
  const isAlert = reasonLower.includes('alert');

  let entitlementType: EntitlementType = 'AD_POSTING';
  if (isSpotlight) entitlementType = 'SPOTLIGHT_HP';
  else if (isPushToTop) entitlementType = 'PUSH_TO_TOP';
  else if (isAlert) entitlementType = 'SMART_ALERT_SLOT';

  const metadata = tx.metadata as Record<string, unknown> | undefined;
  const effectiveDurationDays = typeof metadata?.effectiveDurationDays === 'number'
    ? metadata.effectiveDurationDays
    : (typeof metadata?.durationDays === 'number' ? metadata.durationDays : undefined);

  let validityText = effectiveDurationDays ? `${effectiveDurationDays} day${effectiveDurationDays > 1 ? 's' : ''}` : undefined;

  if (!validityText && entitlementType === 'AD_POSTING') {
    if (ad?.expiresAt && ad?.createdAt) {
      const totalDays = Math.round(
        (new Date(String(ad.expiresAt)).getTime() - new Date(String(ad.createdAt)).getTime()) / (1000 * 60 * 60 * 24)
      );
      validityText = totalDays > 0 ? `${totalDays} day${totalDays !== 1 ? 's' : ''}` : '30 days';
    } else {
      validityText = '30 days';
    }
  }

  let spotlightExpiresAt: string | undefined = undefined;
  let spotlightStatus: 'ACTIVE' | 'EXPIRED' | undefined = undefined;

  if (isSpotlight) {
    const durationDaysCount = effectiveDurationDays || 1;
    const spotEndsMs = txCreatedMs + durationDaysCount * 24 * 60 * 60 * 1000;
    spotlightExpiresAt = new Date(spotEndsMs).toISOString();
    spotlightStatus = spotEndsMs <= now ? 'EXPIRED' : 'ACTIVE';
  }

  return {
    adStatus, adExpiresAt, adRemainingDays, reason, entitlementType,
    validityText, spotlightExpiresAt, spotlightStatus,
  };
}

export function visiblePayments(payments: Snapshot[]) {
  const fifteenMinsAgo = Date.now() - 15 * 60 * 1000;

  // Filter to retain SUCCESS orders and recent active PENDING checkout attempts (< 15 mins)
  return (payments || []).filter((pay: Record<string, unknown>) => {
    const rawStatus = String(pay.status || '').toUpperCase();
    if (!['SUCCESS', 'CAPTURED', 'PAID', 'INITIATED', 'CREATED', 'PENDING', 'FAILED', 'REFUNDED'].includes(rawStatus)) {
      return false;
    }

    // Exclude internal 0-rupee wallet quota adjustments that belong in credit usage ledger
    const meta = pay.metadata as Record<string, unknown> | undefined;
    const desc = String(pay.description || '');
    const isInternalQuota =
      ((pay.amount as number) || 0) === 0 &&
      (meta?.operation === 'credit' ||
        meta?.operation === 'debit' ||
        meta?.adjustment !== undefined ||
        desc.includes('| Credit:') ||
        desc.includes('| Debit:') ||
        desc.includes('smartAlertSlots') ||
        desc.includes('slot restored') ||
        desc.includes('slot consumed'));
    if (isInternalQuota) {
      return false;
    }

    if (['SUCCESS', 'CAPTURED', 'PAID'].includes(rawStatus)) {
      return true;
    }
    const createdAtMs = pay.createdAt ? new Date(String(pay.createdAt)).getTime() : 0;
    // Retain pending checkout sessions created within the last 15 minutes
    return ['INITIATED', 'CREATED', 'PENDING'].includes(rawStatus) && createdAtMs > fifteenMinsAgo;
  });
}
