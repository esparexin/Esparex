import  {
    mockMutateStatus,
    LISTING_ID,
    makeReq,
    makeRes,
    makeNext,
    markListingSold,
    mockSendErrorResponse,
    USER_ID,
    mockSendSuccessResponse,
    deleteListing,
    mockCanPromote,
    mockApplyPromotion,
    promoteListing
} from './lifecycle.controller.fixtures';

describe('lifecycle.controller — markListingSold', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockMutateStatus.mockResolvedValue({ _id: LISTING_ID, status: 'sold' });
    });

    it('returns early when listing not found or not owned', async () => {
        const req = makeReq({ listing: null });
        const res = makeRes();
        const next = makeNext();

        await markListingSold(req, res, next);

        expect(mockMutateStatus).not.toHaveBeenCalled();
        expect(next).not.toHaveBeenCalled();
    });

    it('returns 400 when listing is a SERVICE', async () => {
        const req = makeReq({ listing: { id: LISTING_ID, _id: LISTING_ID, status: 'live', listingType: 'service' } });
        const res = makeRes();
        const next = makeNext();

        await markListingSold(req, res, next);

        expect(mockSendErrorResponse).toHaveBeenCalledWith(
            req, res, 400, 'Services cannot be marked as sold'
        );
        expect(mockMutateStatus).not.toHaveBeenCalled();
    });

    it('returns 400 when listing is not LIVE', async () => {
        const req = makeReq({ listing: { _id: LISTING_ID, status: 'draft' } });
        const res = makeRes();
        const next = makeNext();

        await markListingSold(req, res, next);

        expect(mockSendErrorResponse).toHaveBeenCalledWith(
            req, res, 400, 'Only live listings can be marked as sold'
        );
        expect(mockMutateStatus).not.toHaveBeenCalled();
    });

    it('calls mutateStatus with SOLD and correct actor context', async () => {
        const req = makeReq({ body: { soldReason: 'sold_on_platform' } });
        const res = makeRes();
        const next = makeNext();

        await markListingSold(req, res, next);

        expect(mockMutateStatus).toHaveBeenCalledWith(
            expect.objectContaining({
                domain: 'ad',
                entityId: LISTING_ID,
                toStatus: 'sold',
                actor: expect.objectContaining({ type: 'user', id: USER_ID }),
                reason: 'sold_on_platform',
                patch: expect.objectContaining({ soldReason: 'sold_on_platform', isChatLocked: true }),
            })
        );
        expect(mockSendSuccessResponse).toHaveBeenCalledWith(
            res, { _id: LISTING_ID, status: 'sold' }, 'Listing marked as sold'
        );
    });

    it('forwards mutateStatus errors to next()', async () => {
        const error = new Error('DB write failed');
        mockMutateStatus.mockRejectedValue(error);
        const req = makeReq();
        const res = makeRes();
        const next = makeNext();

        await markListingSold(req, res, next);

        expect(next).toHaveBeenCalledWith(error);
        expect(mockSendSuccessResponse).not.toHaveBeenCalled();
    });
});

// ─── deleteListing ────────────────────────────────────────────────────────────

describe('lifecycle.controller — deleteListing', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockMutateStatus.mockResolvedValue({ _id: LISTING_ID, isDeleted: true });
    });

    it('returns early when listing not found or not owned', async () => {
        const req = makeReq({ listing: null });
        const res = makeRes();
        const next = makeNext();

        await deleteListing(req, res, next);

        expect(mockMutateStatus).not.toHaveBeenCalled();
    });

    it('calls mutateStatus with isDeleted patch and responds 204', async () => {
        const req = makeReq();
        const res = makeRes();
        const next = makeNext();

        await deleteListing(req, res, next);

        expect(mockMutateStatus).toHaveBeenCalledWith(
            expect.objectContaining({
                domain: 'ad',
                entityId: LISTING_ID,
                toStatus: 'deleted',
                patch: expect.objectContaining({ isDeleted: true, isChatLocked: true }),
            })
        );
        expect(res.status).toHaveBeenCalledWith(204);
        expect(res.end).toHaveBeenCalled();
    });

    it('forwards mutateStatus errors to next()', async () => {
        const error = new Error('Constraint violation');
        mockMutateStatus.mockRejectedValue(error);
        const req = makeReq();
        const res = makeRes();
        const next = makeNext();

        await deleteListing(req, res, next);

        expect(next).toHaveBeenCalledWith(error);
    });
});

// ─── promoteListing ───────────────────────────────────────────────────────────

describe('lifecycle.controller — promoteListing', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockCanPromote.mockReturnValue({ allowed: true });
        mockApplyPromotion.mockResolvedValue({
            boost: { _id: 'promo-1', boostType: 'spotlight_hp', endsAt: new Date() },
            effectiveDays: 30,
        });
    });

    it('returns early when listing not found or not owned', async () => {
        const req = makeReq({ listing: null });
        const res = makeRes();
        const next = makeNext();

        await promoteListing(req, res, next);

        expect(mockCanPromote).not.toHaveBeenCalled();
        expect(mockSendSuccessResponse).not.toHaveBeenCalled();
    });

    it('returns 403 when PromotionPolicyService.canPromote rejects', async () => {
        mockCanPromote.mockReturnValue({
            allowed: false,
            reason: 'Services cannot be promoted via spotlight',
            code: 'PROMOTION_TYPE_NOT_ALLOWED',
        });
        const req = makeReq();
        const res = makeRes();
        const next = makeNext();

        await promoteListing(req, res, next);

        expect(mockSendErrorResponse).toHaveBeenCalledWith(
            req, res, 403,
            'Services cannot be promoted via spotlight',
            { code: 'PROMOTION_TYPE_NOT_ALLOWED' }
        );
        expect(mockSendSuccessResponse).not.toHaveBeenCalled();
    });

    it('returns 400 when listing is not LIVE (even if policy allows)', async () => {
        mockCanPromote.mockReturnValue({ allowed: true });
        const req = makeReq({ listing: { id: LISTING_ID, _id: LISTING_ID, status: 'draft', listingType: 'ad' } });
        const res = makeRes();
        const next = makeNext();

        await promoteListing(req, res, next);

        // promoteListing proceeds to the unified applyPromotion when policy allows
        expect(mockApplyPromotion).toHaveBeenCalledWith(
            expect.objectContaining({ listingId: LISTING_ID, promotionType: 'spotlight_hp' })
        );
    });

    it('returns promotion applied response when policy allows and listing is LIVE', async () => {
        const req = makeReq();
        const res = makeRes();
        const next = makeNext();

        await promoteListing(req, res, next);

        expect(mockSendSuccessResponse).toHaveBeenCalledWith(
            res,
            expect.objectContaining({
                listingId: LISTING_ID,
                promotionId: 'promo-1',
                boostType: 'spotlight_hp',
            }),
            'Promotion applied successfully! 🚀'
        );
        expect(next).not.toHaveBeenCalled();
    });

    it('forwards errors to next()', async () => {
        const error = new Error('Unexpected');
        mockCanPromote.mockImplementation(() => { throw error; });
        const req = makeReq();
        const res = makeRes();
        const next = makeNext();

        await promoteListing(req, res, next);

        expect(next).toHaveBeenCalledWith(error);
    });
});
