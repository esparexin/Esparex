import { financialWritesHeld } from '../../../config/financialAvailability';
/**
 * ESPAREX — EntitlementOrchestrator.ts
 *
 * Platform-wide Single Source of Truth for posting entitlements across:
 * - Ads
 * - Services
 * - Spare Parts
 * - Smart Alerts
 *
 * Aggregates policy reads concurrently via Promise.allSettled without duplicating
 * decision logic from AdSlotService or ListingSubmissionPolicy.
 */

import {
  getAdPostingBalance, nextMonthlyResetDate,
} from '../../boosts/application/services/AdSlotService';
import { LISTING_TYPE, type PostingEntitlementMatrixDTO, type SingleEntitlementState } from '@esparex/contracts';
import { getListingRepository } from '../../../composition/listings';
import { getActiveFreeDefaultPlan, inventoryLimits } from '../../payments/application/planQueryHelpers';
import { fetchSmartAlertSlotState } from '../../notifications/application/smartAlertSlotState';
import logger from '../../../utils/logger';

export class EntitlementOrchestrator {
  /**
   * Fetches the complete posting entitlement matrix for a user.
   */
  static async getUserPostingEntitlementMatrix(userId: string): Promise<PostingEntitlementMatrixDTO> {
    const startTime = Date.now();

    const plan = getActiveFreeDefaultPlan();
    const inventory = inventoryLimits(userId, undefined, plan);
    const [adResult, serviceResult, sparePartsResult, alertsResult] = await Promise.allSettled([
      EntitlementOrchestrator.getAdEntitlement(userId, plan),
      EntitlementOrchestrator.getInventoryEntitlement(userId, inventory, LISTING_TYPE.SERVICE),
      EntitlementOrchestrator.getInventoryEntitlement(userId, inventory, LISTING_TYPE.SPARE_PART),
      EntitlementOrchestrator.getSmartAlertsEntitlement(userId, plan),
    ]);

    const durationMs = Date.now() - startTime;
    logger.info('[ENTITLEMENT_ORCHESTRATOR] Matrix generated', { userId, durationMs });

    return {
      ads: adResult.status === 'fulfilled' ? adResult.value : EntitlementOrchestrator.createFallbackState('SERVICE_UNAVAILABLE', 'CONTACT_SUPPORT'),
      services: serviceResult.status === 'fulfilled' ? serviceResult.value : EntitlementOrchestrator.createFallbackState('SERVICE_UNAVAILABLE', 'CONTACT_SUPPORT'),
      spareParts: sparePartsResult.status === 'fulfilled' ? sparePartsResult.value : EntitlementOrchestrator.createFallbackState('SERVICE_UNAVAILABLE', 'CONTACT_SUPPORT'),
      smartAlerts: alertsResult.status === 'fulfilled' ? alertsResult.value : EntitlementOrchestrator.createFallbackState('SERVICE_UNAVAILABLE', 'CONTACT_SUPPORT'),
    };
  }

  private static async getAdEntitlement(userId: string, plan: ReturnType<typeof getActiveFreeDefaultPlan>): Promise<SingleEntitlementState> {
    const balance = await getAdPostingBalance(userId, undefined, plan);
    const allowed = balance.totalRemaining > 0;

    return {
      allowed,
      reason: allowed ? 'OK' : 'QUOTA_EXHAUSTED',
      action: allowed ? 'POST' : financialWritesHeld() ? 'CONTACT_SUPPORT' : 'BUY_AD_PACK',
      limit: balance.freeLimit,
      used: balance.freeUsed,
      remaining: balance.freeRemaining,
      paidCredits: balance.paidCredits,
      resetDate: nextMonthlyResetDate(),
    };
  }

  private static async getInventoryEntitlement(
    userId: string, inventory: ReturnType<typeof inventoryLimits>,
    listingType: typeof LISTING_TYPE.SERVICE | typeof LISTING_TYPE.SPARE_PART,
  ): Promise<SingleEntitlementState> {
    const limit = (await inventory)(listingType === LISTING_TYPE.SERVICE ? 'maxServices' : 'maxParts');
    const used = await getListingRepository().countActiveBySeller({ sellerId: userId, listingType });
    const remaining = Math.max(0, limit - used);
    const allowed = remaining > 0;

    return {
      allowed,
      reason: allowed ? 'OK' : 'ACTIVE_LIMIT_REACHED',
      action: allowed ? 'POST' : 'UPGRADE_PLAN',
      limit,
      used,
      remaining,
    };
  }

  private static async getSmartAlertsEntitlement(
    userId: string, plan: ReturnType<typeof getActiveFreeDefaultPlan>,
  ): Promise<SingleEntitlementState> {
    const { limit, used, remaining, held } = await fetchSmartAlertSlotState(userId, plan);
    if (held) return EntitlementOrchestrator.createFallbackState('SERVICE_UNAVAILABLE', 'CONTACT_SUPPORT');
    const allowed = remaining > 0;
    return {
      allowed, limit, used, remaining, resetDate: nextMonthlyResetDate(),
      reason: allowed ? 'OK' : 'QUOTA_EXHAUSTED',
      action: allowed ? 'POST' : 'BUY_AD_PACK',
    };
  }

  private static createFallbackState(
    reason: SingleEntitlementState['reason'],
    action: SingleEntitlementState['action']
  ): SingleEntitlementState {
    return {
      allowed: false,
      reason,
      action,
      limit: 0,
      used: 0,
      remaining: 0,
    };
  }
}
