import  {
    mockGetSingleParam,
    LISTING_ID,
    mockCollectImmutableFieldErrors,
    mockHasOwnField,
    mockUpdateAd,
    makeReq,
    makeRes,
    makeNext,
    editListing,
    mockSendErrorResponse,
    mockSendSuccessResponse,
    USER_ID
} from './editListing.controller.fixtures';

describe('editListing.controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        // Default: valid ID returned
        mockGetSingleParam.mockReturnValue(LISTING_ID);
        // Default: no immutable field violations
        mockCollectImmutableFieldErrors.mockReturnValue([]);
        // Default: hasOwnField returns false (no location fields)
        mockHasOwnField.mockReturnValue(false);
        // Default: updateAd succeeds
        mockUpdateAd.mockResolvedValue({ _id: LISTING_ID, title: 'Updated title' });
    });

    // ── 1. Missing ID ────────────────────────────────────────────────────────

    it('returns early when getSingleParam returns null (missing :id)', async () => {
        mockGetSingleParam.mockReturnValue(null);

        const req = makeReq();
        const res = makeRes();
        const next = makeNext();

        await editListing(req, res, next);

        expect(mockUpdateAd).not.toHaveBeenCalled();
        expect(next).not.toHaveBeenCalled();
    });

    // ── 2. Listing not owned / not found ────────────────────────────────────

    it('returns early when req.listing is null', async () => {
        const req = makeReq({ listing: null });
        const res = makeRes();
        const next = makeNext();

        await editListing(req, res, next);

        expect(mockUpdateAd).not.toHaveBeenCalled();
        expect(next).not.toHaveBeenCalled();
    });

    // ── 3. Immutable field in body ───────────────────────────────────────────

    it('rejects body containing an immutable field with 400 LOCKED_FIELDS', async () => {
        const lockError = { field: 'sellerId', message: 'Seller cannot be changed while editing a listing.', code: 'IMMUTABLE_FIELD' };
        mockCollectImmutableFieldErrors.mockReturnValue([lockError]);

        const req = makeReq({ body: { title: 'New', sellerId: 'hacker' } });
        const res = makeRes();
        const next = makeNext();

        await editListing(req, res, next);

        expect(mockSendErrorResponse).toHaveBeenCalledWith(
            req, res, 400, 'Validation failed',
            expect.objectContaining({ code: 'LOCKED_FIELDS', details: [lockError] })
        );
        expect(mockUpdateAd).not.toHaveBeenCalled();
    });

    // ── 4. Status blocks ────────────────────────────────────────────────────

    it('blocks edits when listing status is EXPIRED', async () => {
        const req = makeReq({ listing: { _id: LISTING_ID, status: 'expired' } });
        const res = makeRes();
        const next = makeNext();

        await editListing(req, res, next);

        expect(mockSendErrorResponse).toHaveBeenCalledWith(
            req, res, 400, 'Expired or rejected listings are strictly read-only and cannot be edited'
        );
        expect(mockUpdateAd).not.toHaveBeenCalled();
    });

    it('blocks edits when listing status is REJECTED', async () => {
        const req = makeReq({ listing: { _id: LISTING_ID, status: 'rejected' } });
        const res = makeRes();
        const next = makeNext();

        await editListing(req, res, next);

        expect(mockSendErrorResponse).toHaveBeenCalledWith(
            req, res, 400, 'Expired or rejected listings are strictly read-only and cannot be edited'
        );
        expect(mockUpdateAd).not.toHaveBeenCalled();
    });

    it('blocks edits when listing status is PENDING', async () => {
        const req = makeReq({ listing: { _id: LISTING_ID, status: 'pending' } });
        const res = makeRes();
        const next = makeNext();

        await editListing(req, res, next);

        expect(mockSendErrorResponse).toHaveBeenCalledWith(
            req, res, 400, 'Pending listings are view-only and cannot be edited'
        );
        expect(mockUpdateAd).not.toHaveBeenCalled();
    });

    it('allows location change when listing status is DRAFT', async () => {
        mockHasOwnField.mockImplementation((_obj: unknown, field: string) => field === 'location');
        const updatedListing = { _id: LISTING_ID, location: { city: 'Delhi' } };
        mockUpdateAd.mockResolvedValue(updatedListing);

        const req = makeReq({ body: { location: { city: 'Delhi' } } });
        const res = makeRes();
        const next = makeNext();

        await editListing(req, res, next);

        expect(mockUpdateAd).toHaveBeenCalledTimes(1);
        const { schema } = mockSendSuccessResponse.mock.calls[0][2];
        expect(schema.safeParse({ success: true, data: {}, error: null,
            meta: { timestamp: new Date().toISOString(), path: "/listings" } }).success).toBe(false);
        expect(mockSendSuccessResponse).toHaveBeenCalledWith(res, updatedListing, { message: 'Listing updated successfully', schema: expect.anything() });
    });

    // ── 7. Happy path ─────────────────────────────────────────────────────────

    it('calls updateAd with server-controlled context and returns 200', async () => {
        const updatedListing = { _id: LISTING_ID, title: 'Updated title' };
        mockUpdateAd.mockResolvedValue(updatedListing);

        const req = makeReq();
        const res = makeRes();
        const next = makeNext();

        await editListing(req, res, next);

        expect(mockUpdateAd).toHaveBeenCalledWith(
            LISTING_ID,
            expect.objectContaining({ title: 'Updated title' }),
            expect.objectContaining({
                actor: 'USER',
                authUserId: USER_ID,
                sellerId: USER_ID,
            })
        );
        expect(mockSendSuccessResponse).toHaveBeenCalledWith(res, updatedListing, { message: 'Listing updated successfully', schema: expect.anything() });
        expect(next).not.toHaveBeenCalled();
    });

    // ── 8. updateAd throws → forwarded to next() ────────────────────────────

    it('forwards updateAd errors to next()', async () => {
        const error = new Error('DB write failed');
        mockUpdateAd.mockRejectedValue(error);

        const req = makeReq();
        const res = makeRes();
        const next = makeNext();

        await editListing(req, res, next);

        expect(next).toHaveBeenCalledWith(error);
        expect(mockSendSuccessResponse).not.toHaveBeenCalled();
    });

    // ── 9. Multiple locked fields → all errors in one response ───────────────

    it('returns all locked field errors in a single 400 response', async () => {
        const lockErrors = [
            { field: 'categoryId', message: 'Category cannot be changed while editing a listing.', code: 'IMMUTABLE_FIELD' },
            { field: 'brandId', message: 'Brand cannot be changed while editing a listing.', code: 'IMMUTABLE_FIELD' },
        ];
        mockCollectImmutableFieldErrors.mockReturnValue(lockErrors);

        const req = makeReq({ body: { categoryId: 'cat-1', brandId: 'brand-1', title: 'Test' } });
        const res = makeRes();
        const next = makeNext();

        await editListing(req, res, next);

        expect(mockSendErrorResponse).toHaveBeenCalledTimes(1);
        expect(mockSendErrorResponse).toHaveBeenCalledWith(
            req, res, 400, 'Validation failed',
            expect.objectContaining({ details: lockErrors })
        );
        expect(mockUpdateAd).not.toHaveBeenCalled();
    });
});
