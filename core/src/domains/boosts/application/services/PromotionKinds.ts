import { AppError } from '../../../../shared-kernel/errors/AppError';
import { parseHexObjectId } from '../../../../utils/idUtils';
import type { PromotionCreditType } from '../ports/PromotionCreditPort';
import type { ApplyPromotionParams, PromotionKind } from './applyPromotionTypes';

type CanonicalBoostType = 'push_to_top' | 'spotlight_hp' | 'spotlight_cat';

/** Minimal structural view of the Ad document needed for promotion decisions. */
export interface PromotionAdDoc {
    isDeleted?: boolean;
    status?: string;
    listingType?: string;
    sellerId?: { toString(): string };
    isSpotlight?: boolean;
    spotlightExpiresAt?: Date | string | null;
    isBoosted?: boolean;
    boostExpiresAt?: Date | string | null;
    moderationStatus?: string;
    expiresAt?: Date | string | null;
}

export const toBoostType = (kind: PromotionKind): CanonicalBoostType =>
    kind === 'push_to_top' || kind === 'boost' ? 'push_to_top' : kind;

export const toCreditType = (kind: PromotionKind): PromotionCreditType =>
    kind === 'push_to_top' || kind === 'boost' ? 'boostCredits' : 'spotlightCredits';

export const toRequestedType = (kind: PromotionKind): string =>
    kind === 'boost' ? 'push_to_top' : kind;

export const BLOCKED_MODERATION_STATES = new Set(['auto_hidden', 'rejected', 'held_for_review']);

export const isSpotlightKind = (kind: PromotionKind): boolean =>
    kind === 'spotlight_hp' || kind === 'spotlight_cat';

export const DEFAULT_PROMOTION_DAYS = 30;

export function promotionIdentity({ userId, listingId }: Pick<ApplyPromotionParams, 'userId' | 'listingId'>) {
    const userObjId = parseHexObjectId(userId);
    const listingObjId = parseHexObjectId(listingId);
    if (!userObjId || !listingObjId) {
        throw new AppError('Invalid user or listing ID', 400, 'INVALID_ID');
    }
    return { userObjId, listingObjId, idFilter: { $in: [userObjId, userId] } };
}
