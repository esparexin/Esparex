import { configuredLimit } from './planQueryHelpers';
import { monthlyAlertUsage } from '../../notifications/application/smartAlertSlotState';
import UserPlan from '../../../models/UserPlan';
import { readPostingSnapshot } from '../../boosts/application/services/AdSlotService';
import Entitlement from '../../../models/Entitlement';
import Boost from '../../../models/Boost';
import Ad from '../../../models/Ad';
import CreditTransaction from '../../../models/CreditTransaction';
import Transaction from '../../../models/Transaction';
import { PlansWalletMapper, type RawAdMetadata } from '../mappers/PlansWalletMapper';
import { plansWalletV1Schema, type PlansWalletV1DTO } from '@esparex/contracts';
import { CACHE_KEYS } from '../../../utils/redisCache/constants';
import { invalidatePlansWallet } from '../../../utils/redisCache/invalidation';
import redis from '../../../config/redis';

export class DashboardFacade {
  private static CACHE_TTL_SECONDS = 30;

  /**
   * Primary Entry Point: Aggregates domain models concurrently and projects PlansWalletV1DTO.
   * Governance Rule: READ-ONLY orchestration. MUST NOT perform database mutations.
   */
  public static async getDashboardSnapshot(userId: string): Promise<PlansWalletV1DTO> {
    if (!userId) {
      throw new Error('User ID is required for dashboard snapshot aggregation.');
    }

    // Attempt Redis cache read first
    const [cached, { wallet, balance: posting, freePlan }] = await Promise.all([
      this.getCachedSnapshot(userId), readPostingSnapshot(userId),
    ]);
    const freeAlertSlotsBase = configuredLimit(freePlan, 'smartAlerts');
    const balance = { ...posting, freeAlertSlotsBase, monthlyFreeAlertsUsed: monthlyAlertUsage(wallet) };
    if (cached && cached.creditPacks.every(pack => pack.status !== 'ACTIVE' || pack.expiresAt == null || Date.parse(pack.expiresAt) >= Date.now())) {
      return { ...cached, wallet: { ...cached.wallet, ...PlansWalletMapper.monthlyAllowance(balance),
        freeAlertSlotsBase, smartAlertSlots: freeAlertSlotsBase + cached.wallet.paidAlertSlots } };
    }

    // Lookup user listings to query active boosts correctly
    const userAds = await Ad.find({ sellerId: userId }).select('_id title slug seoSlug status expiresAt createdAt').lean();
    const userAdIds = userAds.map((a) => a._id);
    const adTitleMap = new Map(userAds.map((a) => [a._id.toString(), a.title]));
    const adMap = new Map<string, RawAdMetadata>(
      userAds.map((a) => [
        a._id.toString(),
        {
          _id: a._id,
          title: a.title,
          slug: (a as { slug?: string }).slug,
          seoSlug: a.seoSlug,
          status: a.status,
          expiresAt: a.expiresAt,
          createdAt: (a as { createdAt?: Date }).createdAt,
        },
      ])
    );

    const [
      userPlanResult,
      entitlementsResult,
      boostsResult,
      creditTxResult,
      paymentTxResult,
    ] = await Promise.allSettled([
      UserPlan.findOne({ userId, status: 'active' }).populate('planId').lean(),
      Entitlement.find({ userId }).sort({ createdAt: -1 }).lean(),
      userAdIds.length > 0
        ? Boost.find({ entityId: { $in: userAdIds }, isActive: true, endsAt: { $gte: new Date() } }).lean()
        : Promise.resolve([]),
      CreditTransaction.find({ userId }).sort({ createdAt: -1 }).limit(10).lean(),
      Transaction.find({ userId }).sort({ createdAt: -1 }).limit(20).lean(),
    ]);

    // A failed read must never become a cached zero balance or empty history.
    for (const result of [userPlanResult, entitlementsResult, boostsResult, creditTxResult, paymentTxResult]) {
      if (result.status === 'rejected') throw result.reason;
    }
    const userPlan = userPlanResult.status === 'fulfilled' ? userPlanResult.value : undefined;
    const rawEntitlements = entitlementsResult.status === 'fulfilled' ? (entitlementsResult.value || []).filter(entry => entry.sourceType !== 'FREE_ALLOWANCE') : [];

    // Batch resolve planName & durationDays from Transaction.planSnapshot via sourceId (0 N+1 queries)
    const sourceIds = Array.from(
      new Set(
        rawEntitlements
          .map((e: { sourceId?: { toString(): string } }) => e.sourceId?.toString())
          .filter((id: string | undefined): id is string => Boolean(id))
      )
    );

    const sourceTxRecords = sourceIds.length > 0
      ? await Transaction.find({ _id: { $in: sourceIds } }).select('_id planSnapshot').lean()
      : [];

    const txSnapshotMap = new Map<string, { name?: string; durationDays?: number } | undefined>(
      sourceTxRecords.map((tx: { _id: { toString(): string }; planSnapshot?: { name?: string; durationDays?: number } }) => [
        tx._id.toString(),
        tx.planSnapshot,
      ])
    );

    const entitlements = rawEntitlements.map((ent: { sourceId?: { toString(): string }; planName?: string }) => {
      const sourceIdStr = ent.sourceId?.toString();
      const snapshot = sourceIdStr ? txSnapshotMap.get(sourceIdStr) : undefined;
      return {
        ...ent,
        planName: snapshot?.name || ent.planName || undefined,
        planDurationDays: snapshot?.durationDays || undefined,
      };
    });

    const rawBoosts = boostsResult.status === 'fulfilled' ? boostsResult.value || [] : [];
    const boosts = rawBoosts.map((b: { entityId?: { toString(): string }; entityTitle?: string; adTitle?: string }) => {
      const entityIdStr = b.entityId?.toString();
      return {
        ...b,
        entityTitle: (entityIdStr ? adTitleMap.get(entityIdStr) : undefined) || b.entityTitle || b.adTitle || 'Promoted Listing',
      };
    });
    const creditTransactions = creditTxResult.status === 'fulfilled' ? creditTxResult.value || [] : [];
    const paymentTransactions = paymentTxResult.status === 'fulfilled' ? paymentTxResult.value || [] : [];

    const snapshot = plansWalletV1Schema.parse(PlansWalletMapper.mapToV1DTO({
      userPlan: userPlan || undefined,
      userWallet: wallet,
      postingBalance: balance,
      entitlements,
      boosts,
      creditTransactions,
      paymentTransactions,
      adMap,
    }));

    // Cache the snapshot asynchronously
    void this.cacheSnapshot(userId, snapshot);

    return snapshot;
  }

  /**
   * Redis Cache Read Helper
   */
  public static async getCachedSnapshot(userId: string): Promise<PlansWalletV1DTO | null> {
    try {
      if (!redis) return null;
      const key = CACHE_KEYS.plansWallet(userId);
      const data = await redis.get(key);
      if (!data) return null;
      return plansWalletV1Schema.parse(JSON.parse(data));
    } catch {
      return null;
    }
  }

  /**
   * Redis Cache Write Helper
   */
  public static async cacheSnapshot(userId: string, snapshot: PlansWalletV1DTO): Promise<void> {
    try {
      if (!redis) return;
      const key = CACHE_KEYS.plansWallet(userId);
      await redis.set(key, JSON.stringify(snapshot), 'EX', this.CACHE_TTL_SECONDS);
    } catch {
      // Ignore cache write errors
    }
  }

  /**
   * Redis Cache Invalidation Helper (Triggered on payment webhook / credit debit / boost apply)
   */
  public static invalidateCache = invalidatePlansWallet;
}
