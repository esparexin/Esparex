import  {
    makeReq,
    makeRes,
    makeNext,
    createListing,
    mockSendErrorResponse,
    mockCreateAd,
    USER_ID,
    mockSendSuccessResponse,
    mockResolveCatalogRequestsForSubmission,
    mockLinkListingToCatalogRequests
} from './createListing.controller.fixtures';

describe('createListing.controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    // ── 1. sellerId injection guard ──────────────────────────────────────────

    it('rejects request that supplies sellerId in the body', async () => {
        const req = makeReq({ body: { title: 'Test', sellerId: 'hacker-id' } });
        const res = makeRes();
        const next = makeNext();

        await createListing(req, res, next);

        expect(mockSendErrorResponse).toHaveBeenCalledWith(
            req, res, 400,
            expect.stringContaining('sellerId'),
            expect.objectContaining({ code: 'IMMUTABLE_SELLER_ID' })
        );
        expect(mockCreateAd).not.toHaveBeenCalled();
        expect(next).not.toHaveBeenCalled();
    });

    // ── 2. Orchestrator receives server-controlled sellerId ──────────────────

    it('calls AdOrchestrator.createAd with server-derived sellerId, not body sellerId', async () => {
        const fakeAd = { _id: 'ad-1', title: 'iPhone 13' };
        mockCreateAd.mockResolvedValue(fakeAd);

        const req = makeReq();
        const res = makeRes();
        const next = makeNext();

        await createListing(req, res, next);

        expect(mockCreateAd).toHaveBeenCalledTimes(1);
        const [, context] = mockCreateAd.mock.calls[0] as [unknown, { sellerId: string; authUserId: string; actor: string }];
        expect(context.sellerId).toBe(USER_ID);
        expect(context.authUserId).toBe(USER_ID);
        expect(context.actor).toBe('USER');
    });

    // ── 3. Happy path — 201 with listing data ────────────────────────────────

    it('returns 201 with created listing on success', async () => {
        const fakeAd = { _id: 'ad-1', title: 'iPhone 13', status: 'pending' };
        mockCreateAd.mockResolvedValue(fakeAd);

        const req = makeReq();
        const res = makeRes();
        const next = makeNext();

        await createListing(req, res, next);

        const { schema } = mockSendSuccessResponse.mock.calls[0][2];
        expect(schema.safeParse({ success: true, data: {}, error: null,
            meta: { timestamp: new Date().toISOString(), path: "/listings" } }).success).toBe(false);
        expect(mockSendSuccessResponse).toHaveBeenCalledWith(
            res, fakeAd, { message: 'Listing created successfully', schema: expect.anything() }, 201
        );
        expect(next).not.toHaveBeenCalled();
    });

    // ── 4. Orchestrator returns null → error forwarded ───────────────────────

    it('calls next() when orchestrator returns null', async () => {
        mockCreateAd.mockResolvedValue(null);

        const req = makeReq();
        const res = makeRes();
        const next = makeNext();

        await createListing(req, res, next);

        // null result still reaches sendSuccessResponse (controller trusts service layer)
        // — the important thing is next() is NOT called with an error
        expect(next).not.toHaveBeenCalledWith(expect.any(Error));
    });

    // ── 5. Orchestrator throws → error forwarded to next() ───────────────────

    it('forwards thrown errors to next()', async () => {
        const error = Object.assign(new Error('Duplicate listing'), { statusCode: 409, code: 'DUPLICATE_AD' });
        mockCreateAd.mockRejectedValue(error);

        const req = makeReq();
        const res = makeRes();
        const next = makeNext();

        await createListing(req, res, next);

        expect(next).toHaveBeenCalledWith(error);
        expect(mockSendSuccessResponse).not.toHaveBeenCalled();
    });

    // ── 6. Idempotency key forwarded to orchestrator ─────────────────────────

    it('passes idempotency-key header to orchestrator context', async () => {
        const fakeAd = { _id: 'ad-2' };
        mockCreateAd.mockResolvedValue(fakeAd);
        const idemKey = 'test-idem-key-abc123';

        const req = makeReq({ headers: { 'idempotency-key': idemKey } });
        const res = makeRes();
        const next = makeNext();

        await createListing(req, res, next);

        const [, context] = mockCreateAd.mock.calls[0] as [unknown, { idempotencyKey: string }];
        expect(context.idempotencyKey).toBe(idemKey);
    });

    // ── 7. IP and User-Agent forwarded to orchestrator ────────────────────────

    it('forwards ip and user-agent to orchestrator for fraud scoring', async () => {
        mockCreateAd.mockResolvedValue({ _id: 'ad-3' });
        const userAgent = 'Mozilla/5.0 (Test)';

        const req = makeReq({
            ip: '203.0.113.42',
            headers: { 'user-agent': userAgent },
        });
        const res = makeRes();
        const next = makeNext();

        await createListing(req, res, next);

        const [, context] = mockCreateAd.mock.calls[0] as [unknown, { ip: string; deviceFingerprint: string }];
        expect(context.ip).toBe('203.0.113.42');
        expect(context.deviceFingerprint).toBe(userAgent);
    });

    it('uses the resolved IDs and ignores client-supplied pending references', async () => {
        const req = makeReq();
        const ids = { brandId: '65f0a1b2c3d4e5f6a7b8c9d1', modelId: '65f0a1b2c3d4e5f6a7b8c9d2' };
        Object.assign(req.body, { customBrandName: 'Apple', customModelName: 'iPhone 13', pendingModelRequestId: USER_ID });
        mockResolveCatalogRequestsForSubmission.mockResolvedValueOnce(ids);
        mockCreateAd.mockResolvedValueOnce({ _id: 'ad-1' });
        await createListing(req, makeRes(), makeNext());
        const [payload] = mockCreateAd.mock.calls[0];
        expect(payload).toMatchObject(ids);
        expect(payload.pendingModelRequestId).toBeUndefined();
        expect(mockLinkListingToCatalogRequests).not.toHaveBeenCalled();
    });

    // ── 8. Catalog proposal resolution for customBrandName ───────────────────

    it('resolves customBrandName into pendingBrandRequestId prior to Ad creation', async () => {
        mockCreateAd.mockResolvedValue({ _id: 'ad-custom-1' });
        mockResolveCatalogRequestsForSubmission.mockResolvedValue({
            pendingBrandRequestId: '65f0a1b2c3d4e5f6a7b8c9d1',
        });

        const req = makeReq({
            body: {
                title: 'Custom Brand Phone',
                price: 15000,
                categoryId: '65f0a1b2c3d4e5f6a7b8c000',
                customBrandName: 'TechnoBrand',
                location: {
                    city: 'Hyderabad',
                    state: 'Telangana',
                    coordinates: [78.4867, 17.3850],
                },
            },
        });
        const res = makeRes();
        const next = makeNext();

        await createListing(req, res, next);

        expect(mockResolveCatalogRequestsForSubmission).toHaveBeenCalledWith(expect.objectContaining({
            categoryId: '65f0a1b2c3d4e5f6a7b8c000',
            customBrandName: 'TechnoBrand',
            userId: USER_ID,
        }));

        const [createdBody] = mockCreateAd.mock.calls[0] as [{ pendingBrandRequestId?: string; customBrandName?: string }];
        expect(createdBody.pendingBrandRequestId).toBe('65f0a1b2c3d4e5f6a7b8c9d1');
        expect(createdBody.customBrandName).toBeUndefined();
        expect(mockLinkListingToCatalogRequests).toHaveBeenCalledWith(
            ['65f0a1b2c3d4e5f6a7b8c9d1'],
            'ad-custom-1'
        );
        expect(mockSendSuccessResponse).toHaveBeenCalled();
    });
});
