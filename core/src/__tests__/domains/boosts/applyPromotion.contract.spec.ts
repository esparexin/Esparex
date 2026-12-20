import { promoteAdSchema } from '@esparex/contracts';
import  {
    makePort,
    applyPromotion,
    baseParams,
    USER_ID,
    mockSession,
    mockBoostCreate,
    mockAdUpdateOne,
    mockCreditTxCreate,
    mockPackFind,
    mockPackUpdate,
    mockWalletDebit,
    Types,
    futureDate,
    mockBoostFindOne,
    mockAdFindById,
    makeAd,
    mockUserFindById,
    makeUser,
    mockBoostUpdateOne,
    mockLegacyApplyBoost,
    LISTING_ID,
    mockLegacyPromoteAdLogic,
    mockLegacyApplySpotlight
} from './applyPromotion.contract.fixtures';
import { registerEligibility } from './applyPromotion.contract.Eligibility';

describe('applyPromotion — unified promotion contract (P0-1)', () => {
    registerEligibility();

    describe('credit-pool debit (exactly one debit per promotion)', () => {
        it('debits 1 boostCredits via the port for push_to_top, inside the session', async () => {
            const port = makePort();

            await applyPromotion(baseParams({ creditPort: port }));

            expect(port.debitPromotionCredit).toHaveBeenCalledTimes(1);
            expect(port.debitPromotionCredit).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: USER_ID,
                    creditType: 'boostCredits',
                    amount: 1,
                    session: mockSession,
                })
            );
        });

        it('closes the session without replaying a failed credit debit', async () => {
            const port = makePort();
            const failure = new Error('Debit rejected');
            port.debitPromotionCredit.mockRejectedValueOnce(failure);
            await expect(applyPromotion(baseParams({ creditPort: port }))).rejects.toBe(failure);
            expect(port.debitPromotionCredit).toHaveBeenCalledTimes(1);
            expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
            expect(mockSession.endSession).toHaveBeenCalledTimes(1);
            expect(mockBoostCreate).not.toHaveBeenCalled();
            expect(mockCreditTxCreate).not.toHaveBeenCalled();
        });

        it('debits 1 spotlightCredits via the port for spotlight_hp', async () => {
            const port = makePort();

            await applyPromotion(baseParams({ promotionType: 'spotlight_hp', creditPort: port }));

            expect(port.debitPromotionCredit).toHaveBeenCalledWith(
                expect.objectContaining({ creditType: 'spotlightCredits', amount: 1 })
            );
        });

        it.each([true, false])('records one debit and syncs the listing with entitlement funding %s', async funded => {
            const packId = new Types.ObjectId();
            mockPackFind.mockResolvedValue(funded ? [{ _id: packId, remaining: 1, consumed: 0 }] : []);
            const { boost, effectiveDays } = await applyPromotion(baseParams({ creditPort: undefined }));
            expect(mockPackUpdate).toHaveBeenCalledTimes(funded ? 1 : 0);
            expect(mockWalletDebit).toHaveBeenCalledTimes(funded ? 0 : 1);

            expect(mockBoostCreate).toHaveBeenCalledTimes(1);
            const [docs, opts] = mockBoostCreate.mock.calls[0];
            expect(docs[0]).toMatchObject({ boostType: 'push_to_top', isActive: true });
            expect(opts).toMatchObject({ session: mockSession });
            expect(mockAdUpdateOne).toHaveBeenCalledWith(
                expect.anything(),
                { $set: expect.objectContaining({ isBoosted: true }) },
                { session: mockSession }
            );
            expect(mockCreditTxCreate).toHaveBeenCalledTimes(1);
            const [[entry], options] = mockCreditTxCreate.mock.calls[0];
            expect(options.session).toBe(mockSession);
            expect(entry.listingId.toString()).toBe(LISTING_ID);
            expect(entry).toMatchObject({ type: 'DEBIT', amount: 1, metadata: { boostId: boost._id } });
            if (funded) expect(entry.metadata.packsAffected).toEqual([packId.toString()]);
            expect(mockSession.commitTransaction).toHaveBeenCalledTimes(1);
            expect(mockSession.endSession).toHaveBeenCalledTimes(1);
            expect(effectiveDays).toBeGreaterThanOrEqual(1);
            expect(boost.endsAt).toBeInstanceOf(Date);
        });
    });

    describe('idempotency (no double debit)', () => {
        it('rejects a sequential re-apply while an identical active boost exists', async () => {
            const existing = {
                _id: new Types.ObjectId(),
                boostType: 'push_to_top',
                endsAt: futureDate(10),
            };
            mockBoostFindOne.mockImplementation(() => ({
                session: jest.fn().mockResolvedValue(existing),
                sort: jest.fn().mockResolvedValue(existing),
            }));
            const port = makePort();

            await expect(applyPromotion(baseParams({ creditPort: port }))).rejects.toMatchObject({
                code: 'ACTIVE_PROMOTION_EXISTS',
            });
            expect(port.debitPromotionCredit).not.toHaveBeenCalled();
            expect(mockBoostCreate).not.toHaveBeenCalled();
            expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
            expect(mockSession.commitTransaction).not.toHaveBeenCalled();
            expect(mockSession.endSession).toHaveBeenCalledTimes(1);
        });
    });

    describe('boost window (clamp survives; reject loses)', () => {
        it('clamps endsAt to the ad expiry instead of rejecting', async () => {
            const expiresAt = futureDate(5);
            mockAdFindById.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue(makeAd({ expiresAt })),
            }));
            const port = makePort();

            const { boost, effectiveDays } = await applyPromotion(
                baseParams({ durationDays: 30, creditPort: port })
            );

            // clamped, not rejected — the retired listings flow threw here
            expect(new Date(boost.endsAt).getTime()).toBeLessThanOrEqual(expiresAt.getTime());
            expect(effectiveDays).toBeLessThanOrEqual(5);
            expect(port.debitPromotionCredit).toHaveBeenCalledTimes(1);
        });
    });

    describe('admin channel (retired listings flow bypass)', () => {
        it('skips eligibility and debit for admins, and extends an active spotlight', async () => {
            const existing = {
                _id: new Types.ObjectId(),
                boostType: 'spotlight_hp',
                endsAt: futureDate(3),
            };
            mockBoostFindOne.mockImplementation(() => ({
                session: jest.fn().mockResolvedValue(existing),
                sort: jest.fn().mockResolvedValue(existing),
            }));
            // ad would fail every non-admin check: wrong owner, low trust, bad standing
            mockAdFindById.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue(
                    makeAd({
                        sellerId: new Types.ObjectId(),
                        moderationStatus: 'held_for_review',
                        isSpotlight: true,
                        spotlightExpiresAt: futureDate(3),
                    })
                ),
            }));
            mockUserFindById.mockImplementation(() => ({
                select: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue(makeUser({ trustScore: 0 })) }),
            }));
            const port = makePort();

            const { boost } = await applyPromotion(
                baseParams({ promotionType: 'spotlight_hp', isAdmin: true, durationDays: 7, creditPort: port })
            );

            expect(mockCreditTxCreate).not.toHaveBeenCalled();
            expect(port.debitPromotionCredit).not.toHaveBeenCalled();
            expect(mockBoostUpdateOne).toHaveBeenCalledWith(
                { _id: existing._id },
                { $set: { endsAt: expect.any(Date) } },
                { session: mockSession }
            );
            expect(boost._id).toEqual(existing._id);
        });
    });

    describe('feature flag rollback (ENABLE_UNIFIED_APPLY_PROMOTION=OFF)', () => {
        beforeEach(() => {
            process.env.ENABLE_UNIFIED_APPLY_PROMOTION = 'false';
            mockBoostFindOne.mockImplementation(() => ({
                session: jest.fn().mockResolvedValue(null),
                sort: jest.fn().mockResolvedValue({ _id: new Types.ObjectId(), boostType: 'push_to_top', endsAt: futureDate(30) }),
            }));
        });

        it('routes the controller source to the retired payments flow', async () => {
            mockLegacyApplyBoost.mockResolvedValue({ _id: new Types.ObjectId() });

            await applyPromotion(baseParams({ legacySource: 'listing-controller' }));

            expect(mockLegacyApplyBoost).toHaveBeenCalledWith(
                expect.objectContaining({ userId: USER_ID, listingId: LISTING_ID, durationDays: 30 })
            );
            expect(mockLegacyPromoteAdLogic).not.toHaveBeenCalled();
        });

        it('routes the ad-mutation source to the retired listings flow', async () => {
            mockLegacyPromoteAdLogic.mockResolvedValue({ _id: new Types.ObjectId(LISTING_ID) });

            await applyPromotion(
                baseParams({
                    promotionType: 'spotlight_hp',
                    legacySource: 'ad-mutation',
                    durationDays: 7,
                })
            );

            expect(mockLegacyPromoteAdLogic).toHaveBeenCalledWith(
                expect.objectContaining({ id: LISTING_ID, userId: USER_ID, days: 7, type: 'spotlight_hp' })
            );
            expect(mockLegacyApplyBoost).not.toHaveBeenCalled();
            expect(mockLegacyApplySpotlight).not.toHaveBeenCalled();
        });
    });
});

describe('Listing promotion request contract', () => {
    it('preserves the default, supported request types and optional fields', () => {
        expect(promoteAdSchema.parse({ days: 1 })).toEqual({ days: 1, type: 'spotlight' });
        for (const type of ['spotlight', 'top_listing', 'urgent']) {
            const request = { days: 365, type, planType: 'plan', amount: 0 };
            expect(promoteAdSchema.parse(request)).toEqual(request);
        }
    });

    it.each([{ days: 0 }, { days: 366 }, { days: 1.5 }, { days: 1, extra: true }, { days: 1, type: 'boost' }])(
        'rejects invalid request %j', request => expect(promoteAdSchema.safeParse(request).success).toBe(false),
    );
});
