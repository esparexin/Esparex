/**
 * P0-1 CONTRACT — unified `applyPromotion` (boosts domain).
 *
 * Pins the single-flow semantics that the merge of
 * `payments/application/PromotionService` (flow A) and
 * `listings/.../AdPromotionService.promoteAdLogic` (flow B) must satisfy:
 * eligibility (union of both flows' rules), single credit-pool debit,
 * idempotency (no double debit), and the clamped boost window.
 *
 * Written before the merge; the retired flows' semantics are captured here so the
 * consolidation cannot silently drop or change them.
 */
import { Types } from 'mongoose';

const USER_ID = new Types.ObjectId().toHexString();
const LISTING_ID = new Types.ObjectId().toHexString();

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockSession = {
    startTransaction: jest.fn(),
    inTransaction: jest.fn(() => true),
    commitTransaction: jest.fn().mockResolvedValue(undefined),
    abortTransaction: jest.fn().mockResolvedValue(undefined),
    endSession: jest.fn(),
};

const mockAdFindById = jest.fn();
const mockAdCountDocuments = jest.fn();
const mockAdUpdateOne = jest.fn();
jest.mock('@esparex/core/models/Ad', () => ({
    __esModule: true,
    default: {
        findById: (...args: unknown[]) => mockAdFindById(...args),
        countDocuments: (...args: unknown[]) => mockAdCountDocuments(...args),
        updateOne: (...args: unknown[]) => mockAdUpdateOne(...args),
    },
}));

const mockBoostFindOne = jest.fn();
const mockBoostCreate = jest.fn();
const mockBoostUpdateOne = jest.fn();
jest.mock('@esparex/core/models/Boost', () => ({
    __esModule: true,
    default: {
        db: { startSession: async () => mockSession },
        findOne: (...args: unknown[]) => mockBoostFindOne(...args),
        create: (...args: unknown[]) => mockBoostCreate(...args),
        updateOne: (...args: unknown[]) => mockBoostUpdateOne(...args),
    },
}));

const mockUserFindById = jest.fn();
jest.mock('@esparex/core/models/User', () => ({
    __esModule: true,
    default: {
        findById: (...args: unknown[]) => mockUserFindById(...args),
    },
}));

const mockPackFind = jest.fn();
const mockPackUpdate = jest.fn();
const mockWalletDebit = jest.fn();
jest.mock('@esparex/core/models/Entitlement', () => ({
    __esModule: true,
    default: {
        find: () => ({ session: () => ({ lean: mockPackFind }) }),
        updateOne: (...args: unknown[]) => mockPackUpdate(...args),
    },
}));
jest.mock('@esparex/core/models/UserWallet', () => ({
    __esModule: true,
    default: { findOne: () => ({ session: () => ({ lean: async () => null }) }) },
}));
jest.mock('../../../domains/payments/application/WalletService', () => ({
    debit: (...args: unknown[]) => mockWalletDebit(...args),
}));

const mockCreditTxCreate = jest.fn();
jest.mock('@esparex/core/models/CreditTransaction', () => ({
    __esModule: true,
    default: {
        create: (...args: unknown[]) => mockCreditTxCreate(...args),
    },
}));

jest.mock('../../../composition/listings', () => ({
    getListingsCache: () => ({
        invalidateAdFeedCaches: jest.fn().mockResolvedValue(undefined),
        invalidatePublicAdCache: jest.fn().mockResolvedValue(undefined),
    }),
}));

const mockLegacyApplyBoost = jest.fn();
const mockLegacyApplySpotlight = jest.fn();
jest.mock('../../../domains/payments/application/PromotionService', () => ({
    PromotionService: {
        applyBoost: (...args: unknown[]) => mockLegacyApplyBoost(...args),
        applySpotlight: (...args: unknown[]) => mockLegacyApplySpotlight(...args),
    },
}));

const mockLegacyPromoteAdLogic = jest.fn();
jest.mock('../../../domains/listings/application/ad/AdPromotionService', () => ({
    promoteAdLogic: (...args: unknown[]) => mockLegacyPromoteAdLogic(...args),
}));

// ── Imports (after mocks) ────────────────────────────────────────────────────

import { applyPromotion } from '../../../domains/boosts/application/services/ApplyPromotionService';
import type { PromotionCreditPort } from '../../../domains/boosts/application/ports/PromotionCreditPort';

const futureDate = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const makeAd = (overrides: Record<string, unknown> = {}) => ({
    _id: new Types.ObjectId(LISTING_ID),
    isDeleted: false,
    status: 'live',
    listingType: 'ad',
    sellerId: new Types.ObjectId(USER_ID),
    isSpotlight: false,
    isBoosted: false,
    spotlightExpiresAt: null,
    boostExpiresAt: null,
    moderationStatus: 'approved',
    expiresAt: futureDate(60),
    ...overrides,
});

const makeUser = (overrides: Record<string, unknown> = {}) => ({
    trustScore: 80,
    strikeCount: 0,
    ...overrides,
});

const makePort = (): PromotionCreditPort & { debitPromotionCredit: jest.Mock } => ({
    debitPromotionCredit: jest.fn().mockResolvedValue(undefined),
});

beforeEach(() => {
    jest.clearAllMocks();
    process.env.ENABLE_UNIFIED_APPLY_PROMOTION = 'true';

    mockAdFindById.mockImplementation(() => ({ lean: jest.fn().mockResolvedValue(makeAd()) }));
    mockAdCountDocuments.mockResolvedValue(0);
    mockAdUpdateOne.mockResolvedValue({ modifiedCount: 1 });
    mockUserFindById.mockImplementation(() => ({
        select: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue(makeUser()) }),
    }));
    mockBoostFindOne.mockImplementation(() => ({
        session: jest.fn().mockResolvedValue(null),
        sort: jest.fn().mockResolvedValue(null),
    }));
    mockBoostCreate.mockImplementation(async (docs: Record<string, unknown>[]) => [
        { _id: new Types.ObjectId(), ...docs[0] },
    ]);
    mockBoostUpdateOne.mockResolvedValue({ modifiedCount: 1 });
    mockCreditTxCreate.mockResolvedValue([]);
});

const baseParams = (overrides: Record<string, unknown> = {}) => ({
    userId: USER_ID,
    listingId: LISTING_ID,
    entityType: 'ad' as const,
    promotionType: 'push_to_top' as const,
    durationDays: 30,
    creditPort: makePort(),
    ...overrides,
});

export {
    mockAdFindById,
    makeAd,
    makePort,
    applyPromotion,
    baseParams,
    mockBoostCreate,
    futureDate,
    Types,
    mockUserFindById,
    makeUser,
    mockAdCountDocuments,
    USER_ID,
    mockSession,
    mockAdUpdateOne,
    mockCreditTxCreate,
    mockPackFind,
    mockPackUpdate,
    mockWalletDebit,
    mockBoostFindOne,
    mockBoostUpdateOne,
    mockLegacyApplyBoost,
    LISTING_ID,
    mockLegacyPromoteAdLogic,
    mockLegacyApplySpotlight
};
