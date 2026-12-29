import { parseHexObjectId } from '../../../utils/idUtils';
import type { ClientSession } from 'mongoose';
import Entitlement from '../../../models/Entitlement';
import CreditTransaction from '../../../models/CreditTransaction';
import type { EntitlementType } from '@esparex/contracts';

export interface ConsumeEntitlementParams {
  userId: string;
  type: EntitlementType;
  amount?: number;
  reason?: string;
  listingId?: string;
  metadata?: Record<string, unknown>;
  session?: ClientSession;
}

export interface ConsumptionResult {
  success: boolean;
  consumedTotal: number;
  packsAffected: string[];
}

export function activeRights(now = new Date()) {
  return {
    status: 'ACTIVE' as const,
    remaining: { $gt: 0 },
    startsAt: { $lte: now },
    $or: [{ expiresAt: { $gte: now } }, { expiresAt: null }],
  };
}

export function purchasedRights() {
  return { ...activeRights(), sourceType: 'PURCHASED_PACK' as const };
}

export class FEFOEntitlementConsumptionEngine {
  static async recordDebit(entry: Pick<ConsumeEntitlementParams, 'userId' | 'listingId' | 'session' | 'metadata'> & {
    amount: number;
    reason: string;
  }): Promise<void> {
    const { userId, listingId, amount, reason, metadata, session } = entry;
    await CreditTransaction.create([{
      userId: parseHexObjectId(userId) ?? userId,
      listingId: parseHexObjectId(listingId) ?? undefined,
      type: 'DEBIT',
      creditPool: 'PURCHASED',
      amount,
      reason,
      metadata,
    }], { session });
  }

  /**
   * Consumes entitlements according to strict FEFO (First Expiring, First Out) policy.
   * Priority: Packs with earliest expiresAt ASC. Null expiresAt (never expiring) placed LAST.
   * Tie-breaker: createdAt ASC.
   */
  public static async consumeFEFO(params: ConsumeEntitlementParams): Promise<ConsumptionResult> {
    const { userId, type, amount = 1, reason = 'Entitlement FEFO Debit', listingId, session } = params;

    if (!userId || amount <= 0) {
      throw new Error('Valid userId and positive amount are required for FEFO entitlement consumption.');
    }

    const userObjId = parseHexObjectId(userId) ?? userId;

    // Fetch active entitlement packs with remaining quota
    const posting = type === 'AD_POSTING' || type === 'SMART_ALERT_SLOT';
    const packs = await Entitlement.find({
      userId: userObjId,
      type,
      ...(posting ? purchasedRights() : { status: 'ACTIVE', remaining: { $gt: 0 } }),
    })
      .session(session || null)
      .lean();

    if (!packs?.length || (posting && packs.reduce((sum, item) => sum + item.remaining, 0) < amount)) {
      return { success: false, consumedTotal: 0, packsAffected: [] };
    }

    // FEFO Sort: expiresAt ASC (nulls last), then createdAt ASC
    const sortedPacks = packs.sort((a, b) => {
      if (a.expiresAt && b.expiresAt) {
        const diff = new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime();
        if (diff !== 0) return diff;
      } else if (a.expiresAt && !b.expiresAt) {
        return -1; // null expiresAt placed last
      } else if (!a.expiresAt && b.expiresAt) {
        return 1;
      }
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    let remainingNeeded = amount;
    let consumedTotal = 0;
    const packsAffected: string[] = [];

    for (const pack of sortedPacks) {
      if (remainingNeeded <= 0) break;

      const availableInPack = pack.remaining || 0;
      const toDeduct = Math.min(remainingNeeded, availableInPack);

      const newConsumed = (pack.consumed || 0) + toDeduct;
      const newRemaining = availableInPack - toDeduct;
      const newStatus = newRemaining === 0 ? 'EXHAUSTED' : 'ACTIVE';

      const update = await Entitlement.updateOne(
        { _id: pack._id, ...(posting && { ...purchasedRights(), remaining: availableInPack }) },
        {
          $set: {
            consumed: newConsumed,
            remaining: newRemaining,
            status: newStatus,
          },
        },
        { session: session || undefined }
      );

      if (posting && update.modifiedCount !== 1) throw new Error('Purchased entitlement changed during debit.');
      remainingNeeded -= toDeduct;
      consumedTotal += toDeduct;
      packsAffected.push(pack._id.toString());
    }

    if (consumedTotal > 0) {
      await this.recordDebit({
        userId, listingId, session, amount: consumedTotal,
        reason: `${reason} (FEFO consumed ${packsAffected.length} packs)`,
        metadata: { ...params.metadata, packsAffected },
      });
    }

    return {
      success: consumedTotal >= amount,
      consumedTotal,
      packsAffected,
    };
  }
}
