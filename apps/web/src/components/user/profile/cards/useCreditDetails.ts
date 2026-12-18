'use client';
import React from 'react';
import { type CreditLedgerDetailPopupProps, AD_LIFECYCLE_DAYS, DAY_IN_MS } from './creditLedgerDetailPopupSupport';

export function useCreditDetails({ tx, open, onClose }: CreditLedgerDetailPopupProps) {

  const [now] = React.useState(() => Date.now());

  if (!tx) return null;

  const isDebit = tx.type === 'DEBIT';
  const absAmount = Math.abs(tx.amount);
  const creditWord = absAmount === 1 ? 'credit' : 'credits';

  const reasonLower = (tx.reason || '').toLowerCase();
  const isSpotlight =
    tx.entitlementType?.startsWith('SPOTLIGHT') ||
    reasonLower.includes('spotlight');
  const isBoost =
    isSpotlight ||
    tx.entitlementType === 'PUSH_TO_TOP' ||
    reasonLower.includes('boost') ||
    reasonLower.includes('top ad') ||
    Boolean(tx.spotlightExpiresAt);

  // 1. Listing posted date (when ad was created)
  const listingPostedDate =
    tx.adPostedAt ||
    (isBoost && tx.adExpiresAt
      ? new Date(new Date(tx.adExpiresAt).getTime() - AD_LIFECYCLE_DAYS * DAY_IN_MS).toISOString()
      : (isDebit ? tx.createdAt : undefined));

  // 2. Validity duration string (e.g., "7 days", "1 day", "30 days")
  const validityDisplay = (() => {
    if (tx.validityText && tx.validityText !== 'Expired' && !tx.validityText.includes('left')) {
      return tx.validityText;
    }
    if (tx.spotlightExpiresAt) {
      const spotMs = new Date(tx.spotlightExpiresAt).getTime();
      const txMs = new Date(tx.createdAt).getTime();
      const days = Math.max(1, Math.round((spotMs - txMs) / DAY_IN_MS));
      return `${days} day${days !== 1 ? 's' : ''}`;
    }
    if (tx.adExpiresAt) {
      const expMs = new Date(tx.adExpiresAt).getTime();
      const startMs = new Date(listingPostedDate || tx.createdAt).getTime();
      const days = Math.max(1, Math.round((expMs - startMs) / DAY_IN_MS));
      return `${days} day${days !== 1 ? 's' : ''}`;
    }
    return isDebit ? '30 days' : null;
  })();

    return {
        tx, open, onClose, now, isDebit, absAmount, creditWord, isBoost, listingPostedDate,
        validityDisplay,
    };
}
