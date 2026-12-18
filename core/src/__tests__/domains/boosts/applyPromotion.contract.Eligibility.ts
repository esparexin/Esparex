import  {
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
    mockAdCountDocuments
} from './applyPromotion.contract.fixtures';
export function registerEligibility() {
    describe('eligibility (union of both retired flows)', () => {
        it('rejects non-live listings (retired payments flow: PromotionPolicyService)', async () => {
            mockAdFindById.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue(makeAd({ status: 'draft' })),
            }));
            const port = makePort();

            await expect(applyPromotion(baseParams({ creditPort: port }))).rejects.toMatchObject({
                code: 'PROMOTION_STATUS_INVALID',
            });
            expect(port.debitPromotionCredit).not.toHaveBeenCalled();
            expect(mockBoostCreate).not.toHaveBeenCalled();
        });

        it('rejects spare parts (both retired flows)', async () => {
            mockAdFindById.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue(makeAd({ listingType: 'spare_part' })),
            }));

            await expect(applyPromotion(baseParams())).rejects.toMatchObject({
                code: 'PROMOTION_TYPE_NOT_SUPPORTED',
            });
        });

        it('rejects repurchasing an active spotlight on the same listing (tier hierarchy)', async () => {
            mockAdFindById.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue(
                    makeAd({ isSpotlight: true, spotlightExpiresAt: futureDate(10) })
                ),
            }));

            await expect(
                applyPromotion(baseParams({ promotionType: 'spotlight_hp' }))
            ).rejects.toMatchObject({ code: 'ACTIVE_SPOTLIGHT_EXISTS' });
        });

        it('rejects repurchasing an active top-ad but allows top-ad → spotlight upgrade', async () => {
            mockAdFindById.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue(
                    makeAd({ isBoosted: true, boostExpiresAt: futureDate(10) })
                ),
            }));
            const port = makePort();

            await expect(applyPromotion(baseParams({ creditPort: port }))).rejects.toMatchObject({
                code: 'ACTIVE_TOP_AD_EXISTS',
            });
            expect(port.debitPromotionCredit).not.toHaveBeenCalled();

            // upgrade path is allowed
            const result = await applyPromotion(
                baseParams({ promotionType: 'spotlight_hp', creditPort: port })
            );
            expect(result.boost).toBeDefined();
            expect(port.debitPromotionCredit).toHaveBeenCalledTimes(1);
        });

        it('rejects when the caller does not own the listing (retired listings flow)', async () => {
            mockAdFindById.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue(
                    makeAd({ sellerId: new Types.ObjectId() })
                ),
            }));

            await expect(applyPromotion(baseParams())).rejects.toMatchObject({ statusCode: 403 });
        });

        it('rejects low trust score / strikes (retired listings flow)', async () => {
            mockUserFindById.mockImplementation(() => ({
                select: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue(makeUser({ trustScore: 10 })) }),
            }));
            await expect(applyPromotion(baseParams())).rejects.toThrow(
                'Account ineligible for promotion'
            );

            mockUserFindById.mockImplementation(() => ({
                select: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue(makeUser({ strikeCount: 3 })) }),
            }));
            await expect(applyPromotion(baseParams())).rejects.toThrow(
                'Account ineligible for promotion'
            );
        });

        it('rejects ads not in normal moderation standing (retired listings flow)', async () => {
            mockAdFindById.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue(makeAd({ moderationStatus: 'held_for_review' })),
            }));

            await expect(applyPromotion(baseParams())).rejects.toThrow(
                'Ad must be in normal standing'
            );
        });

        it('enforces the 3-concurrent-spotlight cap (retired listings flow)', async () => {
            mockAdCountDocuments.mockResolvedValue(3);

            await expect(
                applyPromotion(baseParams({ promotionType: 'spotlight_hp' }))
            ).rejects.toThrow('Maximum 3 active spotlight promotions');
        });

        it('rejects expired listings (retired payments flow)', async () => {
            mockAdFindById.mockImplementation(() => ({
                lean: jest.fn().mockResolvedValue(
                    makeAd({ status: 'expired', expiresAt: new Date(Date.now() - 1000) })
                ),
            }));

            await expect(applyPromotion(baseParams())).rejects.toMatchObject({ code: 'AD_EXPIRED' });
        });
    });

}
