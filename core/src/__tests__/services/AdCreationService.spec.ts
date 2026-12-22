import  {
    mockNormalizeLocation,
    mockProcessImages,
    mockValidateListingCategoryCapability,
    makeData,
    makeContext,
    AdCreationService,
    SELLER_ID,
    LIFECYCLE_STATUS,
    mockGenerateUniqueSlugWithChecker,
    mongoose,
    mockSparePartModelFind,
    BRAND_ID,
    mockBrandModelFind,
    LISTING_TYPE
} from './AdCreationService.fixtures';

import { validateModelBelongsToBrand } from '../../domains/catalog/application/services/CatalogValidationService';
import { AdPayloadSchema } from '@esparex/contracts';

describe('AdCreationService.preparePayload', () => {
    it('shares the model parent requirement with web and accepts custom pairs', () => {
        const input = makeData({
            screenSize: '', brandId: '',
            location: { locationId: BRAND_ID, city: 'Guntur', state: 'Andhra Pradesh',
                coordinates: { type: 'Point', coordinates: [80.4, 16.3] } },
        });
        const result = AdPayloadSchema.safeParse(input);
        expect(result.error?.issues.map(issue => issue.path)).toEqual([['brandId']]);
        expect(AdPayloadSchema.safeParse({ ...input, modelId: '', customBrandName: 'Apple', customModelName: 'iPhone 15' }).success).toBe(true);
    });

    it('validates a category-only edit against the stored brand and model', async () => {
        const previous = makeData();
        const categoryId = new mongoose.Types.ObjectId().toString();
        jest.mocked(validateModelBelongsToBrand).mockResolvedValueOnce({ ok: false, reason: 'Wrong category' });
        await expect(AdCreationService.preparePayload({ categoryId }, makeContext(), true, previous))
            .rejects.toThrow('Wrong category');
        expect(validateModelBelongsToBrand).toHaveBeenCalledWith(previous.modelId, previous.brandId, categoryId);
    });

    it('retains pending request links when the listing has no canonical IDs', async () => {
        const links = { pendingBrandRequestId: new mongoose.Types.ObjectId().toString(),
            pendingModelRequestId: new mongoose.Types.ObjectId().toString() };
        const data = makeData({ ...links, brandId: undefined, modelId: undefined });
        expect(await AdCreationService.preparePayload(data, makeContext())).toMatchObject(links);
    });

    it('rejects a model without a brand before insertion', async () => {
        await expect(AdCreationService.preparePayload(makeData({ brandId: undefined }), makeContext()))
            .rejects.toThrow(/brand/i);
    });

    beforeEach(() => {
        jest.clearAllMocks();

        mockNormalizeLocation.mockResolvedValue({
            locationId: 'loc-123',
            id: 'loc-123',
            name: 'New York',
            coordinates: [10, 20]
        });

        mockProcessImages.mockResolvedValue([
            { url: 'https://s3/img-1.jpg', thumbnailUrl: 'https://s3/thumb-1.jpg', hash: 'hash1' }
        ]);

        mockValidateListingCategoryCapability.mockResolvedValue({ ok: true });
    });

    // =========================================================================
    // HAPPY PATH: User Creation
    // =========================================================================
    it('should correctly prepare payload for a standard user ad', async () => {
        const data = makeData();
        const context = makeContext();

        const payload = await AdCreationService.preparePayload(data, context);

        // Sanitization
        expect(payload.title).toBe('Fresh iPhone 15 Pro'); // Trimmed

        // Defaults
        expect(payload.sellerId).toBe(SELLER_ID);
        expect(payload.status).toBe(LIFECYCLE_STATUS.PENDING);
        expect(payload.moderationStatus).toBe('held_for_review');
        expect(payload.createdAt).toBeInstanceOf(Date);
        expect(payload.updatedAt).toBeInstanceOf(Date);

        // Slug
        expect(payload.seoSlug).toBe('unique-listing-slug');
        expect(mockGenerateUniqueSlugWithChecker).toHaveBeenCalledWith('Fresh iPhone 15 Pro', expect.any(Function), undefined);

        // Quality Score
        expect(payload.listingQualityScore).toBe(90);
    });

    // =========================================================================
    // HAPPY PATH: Admin Creation
    // =========================================================================
    it('should correctly prepare payload for an admin created listing (Auto-Approve)', async () => {
        const data = makeData();
        const context = makeContext({ actor: 'ADMIN' });

        const payload = await AdCreationService.preparePayload(data, context);

        expect(payload.status).toBe(LIFECYCLE_STATUS.LIVE);
        expect(payload.moderationStatus).toBe('auto_approved');
        expect(payload.expiresAt).toBeDefined(); // Admin-created live ads get immediate expiry
    });

    // =========================================================================
    // VALIDATION: Sanitization & Errors
    // =========================================================================
    it('should throw error if description is too short', async () => {
        const data = makeData({ description: 'Too short' });
        const context = makeContext();

        await expect(AdCreationService.preparePayload(data, context))
            .rejects.toThrow('Description must be at least 20 characters');
    });

    it('should strip HTML tags from title and description', async () => {
        const data = makeData({
            title: '<b>Bold Title</b>',
            description: '<p>Paragraph with enough characters to pass validation.</p>'
        });
        const context = makeContext();

        const payload = await AdCreationService.preparePayload(data, context);

        expect(payload.title).toBe('Bold Title');
        expect(payload.description).toBe('Paragraph with enough characters to pass validation.');
    });

    it('should throw error if category capability validation fails', async () => {
        mockValidateListingCategoryCapability.mockResolvedValue({ ok: false, reason: 'Category full' });
        const data = makeData();
        const context = makeContext();

        await expect(AdCreationService.preparePayload(data, context))
            .rejects.toThrow('Category full');
    });

    // =========================================================================
    // BRANCH: Spare Parts Snapshots
    // =========================================================================
    it('should generate spare parts snapshot when feature is enabled', async () => {
        const partId = new mongoose.Types.ObjectId().toString();
        const data = makeData({ spareParts: [partId] });
        const context = makeContext();

        mockSparePartModelFind.mockReturnValue({
            select: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue([{
                    _id: partId,
                    name: 'Screen Replacement',
                    brandId: new mongoose.Types.ObjectId(BRAND_ID)
                }])
            })
        });

        mockBrandModelFind.mockReturnValue({
            select: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue([{
                    _id: new mongoose.Types.ObjectId(BRAND_ID),
                    name: 'Apple'
                }])
            })
        });

        const payload = await AdCreationService.preparePayload(data, context);

        expect(payload.sparePartsSnapshot).toBeDefined();
        expect(payload.sparePartsSnapshot?.[0].name).toBe('Screen Replacement');
        expect(payload.sparePartsSnapshot?.[0].brand).toBe('Apple');
    });

    // =========================================================================
    // BRANCH: Image Processing
    // =========================================================================
    it('should handle image processing for service listings', async () => {
        const data = makeData({
            listingType: LISTING_TYPE.SERVICE,
            images: ['service-img.jpg'],
        });
        const context = makeContext({
            business: {
                status: 'live',
                locationId: new mongoose.Types.ObjectId().toString(),
                location: {
                    address: 'Test Address',
                    locationId: new mongoose.Types.ObjectId().toString(),
                }
            }
        });

        await AdCreationService.preparePayload(data, context);

        // Verification of folder path
        expect(mockProcessImages).toHaveBeenCalledWith(
            ['service-img.jpg'],
            expect.stringMatching(/^services\//)
        );
    });

    // =========================================================================
    // SERVICE QUALITY: Specific Calculation
    // =========================================================================
    it('should use calculateServiceQuality for service listings', async () => {
        const data = makeData({
            listingType: LISTING_TYPE.SERVICE,
        });
        const context = makeContext({
            business: {
                status: 'live',
                locationId: new mongoose.Types.ObjectId().toString(),
                location: {
                    address: 'Test Address',
                    locationId: new mongoose.Types.ObjectId().toString(),
                }
            }
        });

        const payload = await AdCreationService.preparePayload(data, context);

        expect(payload.listingQualityScore).toBe(85); // Value from calculateServiceQuality mock
    });
});
