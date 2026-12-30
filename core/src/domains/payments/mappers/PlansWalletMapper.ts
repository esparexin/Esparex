import { evaluateCreditPack, resolveDashboardCredits } from '../domain/policies/DashboardCreditPolicy';
import {
  distinctPromotions, evaluateCreditActivity, visiblePayments, type RawAdMetadata,
} from '../domain/policies/DashboardActivityPolicy';
import type {
  PlansWalletV1DTO,
  SubscriptionSummaryDTO,
  WalletSummaryDTO,
  CreditPackDTO,
  PromotionDTO,
  CreditLedgerDTO,
  PaymentSummaryDTO,
  EntitlementType,
  EntitlementSourceType,
} from '@esparex/contracts';
import { nextMonthlyResetDate, type AdPostingBalance } from '../../boosts/application/services/AdSlotService';
import { promotionSchema } from '@esparex/contracts';

export type { RawAdMetadata } from '../domain/policies/DashboardActivityPolicy';

export interface RawDashboardData {
  userPlan?: unknown;
  planCatalogItem?: unknown;
  userWallet?: unknown;
  postingBalance: Pick<AdPostingBalance, 'freeLimit' | 'freeUsed' | 'freeRemaining'> & { freeAlertSlotsBase: number; monthlyFreeAlertsUsed: number };
  entitlements?: unknown[];
  boosts?: unknown[];
  creditTransactions?: unknown[];
  paymentTransactions?: unknown[];
  adMap?: Map<string, RawAdMetadata>;
}

export class PlansWalletMapper {
  public static mapToV1DTO(data: RawDashboardData): PlansWalletV1DTO {
    return {
      subscription: this.mapSubscription(data.userPlan as Record<string, unknown> | undefined, data.planCatalogItem as Record<string, unknown> | undefined),
      wallet: this.mapWallet(data.postingBalance, data.userWallet as Record<string, unknown> | undefined, data.entitlements as Record<string, unknown>[] | undefined),
      creditPacks: this.mapCreditPacks((data.entitlements || []) as Record<string, unknown>[]),
      activePromotions: this.mapPromotions((data.boosts || []) as Record<string, unknown>[]),
      recentUsage: this.mapRecentUsage((data.creditTransactions || []) as Record<string, unknown>[], data.adMap),
      recentPayments: this.mapRecentPayments((data.paymentTransactions || []) as Record<string, unknown>[]),
    };
  }

  private static mapSubscription(userPlan?: Record<string, unknown>, planCatalogItem?: Record<string, unknown>): SubscriptionSummaryDTO | null {
    if (!userPlan) return null;

    const userPlanIdObj = userPlan.planId as Record<string, unknown> | undefined;
    const planName = (planCatalogItem?.name as string) || (userPlanIdObj?.name as string) || 'Subscription Plan';
    const category = ((planCatalogItem?.category as string) || (userPlanIdObj?.category as string) || 'PRO').toUpperCase() as SubscriptionSummaryDTO['category'];
    const isDateExpired = userPlan.endDate ? new Date(String(userPlan.endDate)).getTime() < Date.now() : false;
    const rawStatus = ((userPlan.status as string) || 'ACTIVE').toUpperCase();
    const status = isDateExpired ? 'EXPIRED' : (['ACTIVE', 'EXPIRED', 'SUSPENDED'].includes(rawStatus) ? (rawStatus as SubscriptionSummaryDTO['status']) : 'ACTIVE');

    let daysRemaining: number | null = null;
    if (userPlan.endDate) {
      const now = new Date();
      const end = new Date(String(userPlan.endDate));
      const diffMs = end.getTime() - now.getTime();
      daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    }

    return {
      planId: (userPlanIdObj?._id as { toString(): string } | undefined)?.toString() || String(userPlan.planId || ''),
      planName,
      category: ['FREE', 'BASIC', 'PRO', 'BUSINESS', 'ENTERPRISE'].includes(category) ? category : 'PRO',
      status,
      startDate: userPlan.startDate ? new Date(String(userPlan.startDate)).toISOString() : new Date().toISOString(),
      endDate: userPlan.endDate ? new Date(String(userPlan.endDate)).toISOString() : null,
      daysRemaining,
    };
  }

  public static monthlyAllowance(balance: RawDashboardData['postingBalance']) {
    return {
      monthlyFreeAdsTotal: balance.freeLimit,
      monthlyFreeAdsUsed: balance.freeUsed,
      monthlyFreeAdsRemaining: balance.freeRemaining,
      monthlyFreeAlertsUsed: balance.monthlyFreeAlertsUsed,
      nextMonthlyResetDate: nextMonthlyResetDate(),
    };
  }

  private static mapWallet(balance: RawDashboardData['postingBalance'], userWallet?: Record<string, unknown>, entitlements?: Record<string, unknown>[]): WalletSummaryDTO {
    return {
      userId: String(userWallet?.userId || ''),
      ...this.monthlyAllowance(balance),
      ...resolveDashboardCredits(balance.freeAlertSlotsBase, userWallet, entitlements),
    };
  }

  private static mapCreditPacks(entitlements: Record<string, unknown>[]): CreditPackDTO[] {
    const nowTime = Date.now();
    return entitlements.map((ent) => {
      const { startsAt, resolvedExpiry, status, remaining } = evaluateCreditPack(ent, nowTime);

      return {
        packId: (ent._id as { toString(): string } | undefined)?.toString() || String(ent.id || ''),
        planName: (ent.planName as string | undefined) || undefined,
        entitlementType: ((ent.type as string) || 'AD_POSTING') as EntitlementType,
        totalGranted: (ent.quantity as number) || 0,
        consumed: (ent.consumed as number) || 0,
        remaining,
        sourceType: ((ent.sourceType as string) || 'PURCHASED_PACK') as EntitlementSourceType,
        purchaseDate: startsAt.toISOString(),
        expiresAt: resolvedExpiry?.toISOString() ?? null,
        status,
      };
    });
  }

  private static mapPromotions(boosts: Record<string, unknown>[]): PromotionDTO[] {
    const uniqueBoosts = distinctPromotions(boosts);
    return uniqueBoosts.slice(0, 10).map((boost) => {
      const startsAt = boost.startsAt ? new Date(String(boost.startsAt)) : new Date();
      const endsAt = boost.endsAt ? new Date(String(boost.endsAt)) : new Date();
      const now = new Date();
      const diffMs = endsAt.getTime() - now.getTime();
      const daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      const rawType = (boost.boostType as string) || (boost.type as string) || 'SPOTLIGHT_CAT';

      return {
        promotionId: (boost._id as { toString(): string } | undefined)?.toString() || String(boost.id || ''),
        entityId: (boost.entityId as { toString(): string } | undefined)?.toString() || String(boost.adId || ''),
        entityTitle: (boost.entityTitle as string) || (boost.adTitle as string) || 'Promoted Listing',
        type: promotionSchema.shape.type.parse(rawType.toUpperCase()),
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        daysRemaining,
      };
    });
  }

  public static mapCreditTransactions(
    transactions: unknown[],
    adMap?: Map<string, RawAdMetadata>
  ): CreditLedgerDTO[] {
    const now = Date.now();
    return (transactions as Record<string, unknown>[]).map((tx) => {
      const listingIdStr = (tx.listingId as { toString(): string } | undefined)?.toString();
      const ad = listingIdStr && adMap ? adMap.get(listingIdStr) : undefined;
      const adTitle = (ad?.title as string | undefined) || undefined;
      const adSlug = ((ad?.seoSlug as string) || (ad?.slug as string) || listingIdStr) || undefined;

      const txCreatedMs = tx.createdAt ? new Date(String(tx.createdAt)).getTime() : now;
      const {
        adStatus, adExpiresAt, adRemainingDays, reason, entitlementType,
        validityText, spotlightExpiresAt, spotlightStatus,
      } = evaluateCreditActivity({ tx, ad, txCreatedMs, now });

      const adPostedAt: string | undefined = ad?.createdAt
        ? new Date(String(ad.createdAt)).toISOString()
        : undefined;

      return {
        transactionId: (tx._id as { toString(): string } | undefined)?.toString() || String(tx.id || ''),
        type: ((tx.type as string) || 'DEBIT') as CreditLedgerDTO['type'],
        creditPool: ((tx.creditPool as string) || 'PURCHASED') as CreditLedgerDTO['creditPool'],
        amount: (tx.amount as number | undefined) ?? 1,
        entitlementType,
        reason,
        listingId: listingIdStr,
        adTitle,
        adSlug,
        adStatus,
        adPostedAt,
        adExpiresAt,
        adRemainingDays,
        validityText,
        spotlightExpiresAt,
        spotlightStatus,
        createdAt: new Date(txCreatedMs).toISOString(),
      };
    });
  }

  private static mapRecentUsage(
    transactions: Record<string, unknown>[],
    adMap?: Map<string, RawAdMetadata>
  ): CreditLedgerDTO[] {
    return this.mapCreditTransactions(transactions.slice(0, 10), adMap);
  }

  private static mapRecentPayments(payments: Record<string, unknown>[]): PaymentSummaryDTO[] {
    const activePayments = visiblePayments(payments);
    return activePayments.slice(0, 10).map((pay: Record<string, unknown>) => {
      const rawStatus = String(pay.status || '').toUpperCase();
      let status: PaymentSummaryDTO['status'] = 'PENDING';
      if (['SUCCESS', 'CAPTURED', 'PAID'].includes(rawStatus)) {
        status = 'SUCCESS';
      } else if (rawStatus === 'FAILED') {
        status = 'FAILED';
      } else if (rawStatus === 'REFUNDED') {
        status = 'REFUNDED';
      } else {
        status = 'PENDING';
      }

      const payId = (pay._id as { toString(): string } | undefined)?.toString() || String(pay.orderId || pay.id || '');
      const planSnapshot = pay.planSnapshot as Record<string, unknown> | undefined;

      return {
        orderId: payId,
        amount: (pay.amount as number) || 0,
        currency: (pay.currency as string) || 'INR',
        status,
        description: (pay.description as string) || (pay.title as string) || (planSnapshot?.name as string) || 'Payment Order',
        invoicePdfUrl: (pay.invoicePdfUrl as string) || (pay.invoiceUrl as string) || `/api/v1/payments/invoice/${payId}`,
        createdAt: pay.createdAt ? new Date(String(pay.createdAt)).toISOString() : new Date().toISOString(),
      };
    });
  }
}
