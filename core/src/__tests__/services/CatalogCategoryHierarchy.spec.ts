import { categorySchemaUpdateBodySchema } from '../../validators/catalog.validator';
import { parseHexObjectId } from '../../utils/idUtils';
import { validateCategoryParentHierarchy } from '../../domains/catalog/application/services/CategoryParentPolicy';
import mongoose from 'mongoose';
import CategoryQueryBuilder from '../../utils/CategoryQueryBuilder';
import { CatalogFacade } from '@esparex/shared';

describe('CatalogCategoryHierarchy & CategoryQueryBuilder Safety', () => {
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
