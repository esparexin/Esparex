import { catalogRequestResponses } from '@esparex/contracts';
import { getCatalogRequestStats } from '../../domains/catalog/application/services/CatalogRequestService';
import CatalogRequest from '../../models/CatalogRequest';
import { serializeDoc } from '../../utils/serialize';
import { categorySchemaUpdateBodySchema } from '../../validators/catalog.validator';
import { parseHexObjectId, parseHexObjectIds } from '../../utils/idUtils';
import { validateCategoryParentHierarchy } from '../../domains/catalog/application/services/CategoryParentPolicy';
import mongoose from 'mongoose';
import CategoryQueryBuilder from '../../utils/CategoryQueryBuilder';
import { CatalogFacade } from '@esparex/shared';

describe('CatalogCategoryHierarchy & CategoryQueryBuilder Safety', () => {
    it('omits missing references and unsets stored nulls without clearing nullable moderation fields', async () => {
        const id = new mongoose.Types.ObjectId();
        const fields = { requestType: 'brand', categoryId: id, requestedName: '  Acme   TV ', requestedBy: id };
        const request = new CatalogRequest({ ...fields, parentBrandId: id });
        await request.validate();
        expect(request.canonicalName).toBe('acme tv');
        expect(request.parentBrandId).toBeUndefined();
        expect(request.listingId).toBeUndefined();

        const hydratedRequest = CatalogRequest.hydrate({ ...fields, parentBrandId: null, listingId: null, adminNotes: null });
        const serialized = serializeDoc(hydratedRequest);
        expect(serialized.parentBrandId).toBeUndefined();
        expect(serialized.listingId).toBeUndefined();
        expect(serialized.adminNotes).toBeNull();
        await hydratedRequest.validate();
        expect(hydratedRequest.$getChanges().$unset).toMatchObject({ parentBrandId: 1, listingId: 1 });

        const model = new CatalogRequest({ ...fields, requestType: 'model', parentBrandId: id, listingId: id });
        await model.validate();
        expect(serializeDoc(model)).toMatchObject({ parentBrandId: String(id), listingId: String(id) });
    });

    it('groups merged and historical duplicate requests in the same reporting bucket', async () => {
        const rows = [
            { _id: { requestType: 'brand', status: 'merged' }, count: 2 },
            { _id: { requestType: 'model', status: 'duplicate' }, count: 1 },
            { _id: { requestType: 'model', status: 'resolved' }, count: 3 },
        ];
        const aggregate = jest.spyOn(mongoose.Aggregate.prototype, 'exec').mockResolvedValueOnce(rows);
        const count = jest.spyOn(mongoose.Query.prototype, 'exec').mockResolvedValueOnce(6);
        try {
            const stats = await getCatalogRequestStats({});
            expect(catalogRequestResponses.stats.shape.data.parse(stats)).toMatchObject({
                total: 6,
                byStatus: { total: 6, duplicate: 3, resolved: 3 },
                byRequestType: { brand: { duplicate: 2, total: 2 }, model: { duplicate: 1, total: 4 } },
            });
        } finally {
            aggregate.mockRestore();
            count.mockRestore();
        }
    });

    it('allows clearing filters and persists only contract fields for category options', () => {
        const filter = { id: 'color', name: 'Color', type: 'select', options: [{ value: 'b', label: 'Blue' }] };
        const parse = (filters: unknown[]) => categorySchemaUpdateBodySchema.safeParse({ filters });
        expect(parse([]).success).toBe(true);
        expect(parse([{ ...filter, extra: true }]).data).toEqual({ filters: [filter] });
        expect(parse([{ ...filter, options: [{ value: {}, label: 'Blue' }] }]).success).toBe(false);
        expect(parse([null]).success).toBe(false);
    });

    it('accepts only scalar hex IDs at the query boundary', () => {
        const id = new mongoose.Types.ObjectId().toHexString();
        expect(parseHexObjectId(id.toUpperCase())?.toHexString()).toBe(id);
        expect(parseHexObjectIds([[id], id, null, 'invalid']).map(value => value.toHexString())).toEqual([id]);
        expect(parseHexObjectId([id])).toBeNull();
        expect(parseHexObjectId({ toString: () => id })).toBeNull();
        expect(parseHexObjectId(' ' + id)).toBeNull();
    });

    it('distinguishes an absent parent from an invalid parent ID', async () => {
        await expect(validateCategoryParentHierarchy(undefined, undefined)).resolves.toBe(true);
        await expect(validateCategoryParentHierarchy(undefined, 'invalid')).resolves.toBe(false);
    });

    it('preserves catalog normalization, formatting and validation across public namespaces', () => {
        const { category, brand, model, sparePart, serviceType, screenSize } = CatalogFacade;
        const label = '  Smart TV  ';
        expect(category.normalize.normalizeToken(label)).toBe('smart-tv');
        expect(brand.normalize.buildBrandSlug(label)).toBe('smart-tv');
        expect(model.normalize.normalizeModelName(label)).toBe('Smart TV');
        expect(sparePart.format.formatSparePartDisplayName()).toBe('');
        expect(serviceType.format.formatServiceTypeDisplayName(label)).toBe('Smart TV');
        expect(screenSize.validate.validateScreenSizeName('!').ok).toBe(false);
        expect(category.validate.assignableCategoryIdSet([{ id: 'a', isActive: true }])).toEqual(new Set(['a']));
    });

    it('trims collapsed separators at both slug boundaries', () => {
        const { normalizeToken } = CatalogFacade.category.normalize;
        expect(normalizeToken('---TV / / Audio___')).toBe('tv-audio');
        expect(normalizeToken('---')).toBe('');
        expect(normalizeToken('TV-4K')).toBe('tv-4k');
    });

    it('should canonicalize category slugs using CatalogFacade in @esparex/shared', () => {
        expect(CatalogFacade.category.normalize.canonicalizeCategorySlug('mobiles')).toBe('mobiles');
        expect(CatalogFacade.category.normalize.canonicalizeCategorySlug('smartphones')).toBe('mobiles');
        expect(CatalogFacade.category.normalize.canonicalizeCategorySlug('laptop')).toBe('laptops');
        expect(CatalogFacade.category.normalize.canonicalizeCategorySlug('mobile-phones')).toBe('mobiles');
    });

    it('should generate empty query {} for explicitly empty categoryIds array without categoryId (no null injection)', () => {
        const query = CategoryQueryBuilder.forSingular()
            .withFilters({ categoryIds: [] })
            .build();
        expect(query).toEqual({});
        expect(query).not.toHaveProperty('categoryId', null);
    });

    it('should generate $in query when multiple valid subcategory ObjectIds are provided', () => {
        const id1 = new mongoose.Types.ObjectId().toString();
        const id2 = new mongoose.Types.ObjectId().toString();
        const query = CategoryQueryBuilder.forSingular()
            .withFilters({ categoryIds: [id1, id2] })
            .build();
        expect(query).toHaveProperty(['categoryId', '$in', 'length'], 2);
    });

    it('should return empty string for null, undefined, or whitespace slug inputs', () => {
        expect(CatalogFacade.category.normalize.canonicalizeCategorySlug(null)).toBe('');
        expect(CatalogFacade.category.normalize.canonicalizeCategorySlug(undefined)).toBe('');
        expect(CatalogFacade.category.normalize.canonicalizeCategorySlug('   ')).toBe('');
    });
});
