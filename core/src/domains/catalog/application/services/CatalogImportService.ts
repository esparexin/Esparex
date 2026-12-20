import mongoose from 'mongoose';
import slugify from 'slugify';
import { nanoid } from 'nanoid';
import Category, { ICategory } from '../../../../models/Category';
import Brand from '../../../../models/Brand';
import Model from '../../../../models/Model';
import { CatalogOrchestrator } from './CatalogOrchestrator';
import { CATALOG_APPROVAL_STATUS, type AdminImportResult } from '@esparex/contracts';
import { countImportedRecords, createImportResult } from '../../../../db/mutations/bulkWrite';

const dedupeObjectIds = (ids: Array<string | mongoose.Types.ObjectId | undefined | null>): mongoose.Types.ObjectId[] => {
    const deduped = new Map<string, mongoose.Types.ObjectId>();
    for (const rawId of ids) {
        if (!rawId) continue;
        const id = rawId instanceof mongoose.Types.ObjectId ? rawId.toString() : String(rawId);
        if (mongoose.Types.ObjectId.isValid(id) && !deduped.has(id)) {
            deduped.set(id, new mongoose.Types.ObjectId(id));
        }
    }
    return Array.from(deduped.values());
};

type CategoryMap = Map<string, mongoose.Types.ObjectId>;

type BrandRecord = { _id: mongoose.Types.ObjectId; name: string; categoryIds?: mongoose.Types.ObjectId[]; isDeleted?: boolean };

type BrandMap = Map<string, BrandRecord>;

/**
 * Fetches and builds category and brand lookup maps for import operations.
 * Shared by importBrands and importModels to avoid duplicate DB fetch logic.
 */
const buildImportLookupMaps = async (): Promise<{ categoryMap: CategoryMap; brandMap: BrandMap }> => {
    const allCategories = await Category.find({}, { _id: 1, name: 1 }).lean<{ _id: mongoose.Types.ObjectId; name: string }[]>();
    const categoryMap = new Map(allCategories.map(c => [c.name.toLowerCase(), c._id]));

    const allBrands = await Brand.find({}, { _id: 1, name: 1, categoryIds: 1, isDeleted: 1 }).lean<BrandRecord[]>();
    const brandMap: BrandMap = new Map();
    for (const b of allBrands) {
        const key = b.name.toLowerCase();
        const existing = brandMap.get(key);
        if (!existing || (existing.isDeleted && !b.isDeleted)) {
            brandMap.set(key, b);
        }
    }

    return { categoryMap, brandMap };
};

export class CatalogImportService {
    static async importCategories(data: Partial<ICategory>[]): Promise<AdminImportResult> {
        const result = createImportResult();
        const ops = data.filter(item => item.name && item.slug).map(item => ({
            updateOne: {
                filter: { slug: item.slug },
                update: {
                    $set: {
                        name: item.name,
                        icon: item.icon,
                        description: item.description,
                        isActive: true,
                        approvalStatus: CATALOG_APPROVAL_STATUS.APPROVED
                    }
                },
                upsert: true
            }
        }));

        try {
            if (ops.length > 0) {
                const bulkRes = await Category.bulkWrite(ops);
                result.success = countImportedRecords(bulkRes);
            }
        } catch (error) {
            result.failed = data.length;
            result.errors.push(`Bulk category import failed: ${String(error)}`);
        }
        return result;
    }

    static async importBrands(data: { name: string, categories: string[] }[]): Promise<AdminImportResult> {
        const result = createImportResult();

        try {
            const { categoryMap, brandMap } = await buildImportLookupMaps();

            const ops: unknown[] = [];

            for (const item of data) {
                const categoryIds = item.categories
                    .map(name => categoryMap.get(name.toLowerCase()))
                    .filter((id): id is mongoose.Types.ObjectId => !!id);

                if (categoryIds.length === 0) {
                    result.errors.push(`Brand '${item.name}': No valid categories found.`);
                    result.failed++;
                    continue;
                }

                const existingBrand = brandMap.get(item.name.toLowerCase());
                if (existingBrand) {
                    const mergedCategoryIds = dedupeObjectIds([...(existingBrand.categoryIds || []), ...categoryIds]);
                    ops.push({
                        updateOne: {
                            filter: { _id: existingBrand._id },
                            update: {
                                $set: {
                                    categoryId: mergedCategoryIds[0],
                                    categoryIds: mergedCategoryIds,
                                    isDeleted: false,
                                    deletedAt: undefined,
                                    isActive: true,
                                    approvalStatus: CATALOG_APPROVAL_STATUS.APPROVED
                                }
                            }
                        }
                    });
                } else {
                    ops.push({
                        insertOne: {
                            document: {
                                name: item.name,
                                slug: slugify(item.name, { lower: true, strict: true, trim: true }) + '-' + nanoid(5),
                                categoryId: categoryIds[0],
                                categoryIds: dedupeObjectIds(categoryIds),
                                isActive: true,
                                approvalStatus: CATALOG_APPROVAL_STATUS.APPROVED
                            }
                        }
                    });
                }
            }

            if (ops.length > 0) {

                const bulkRes = await Brand.bulkWrite(ops as Parameters<typeof Brand.bulkWrite>[0]);
                result.success = countImportedRecords(bulkRes);
            }
        } catch (error) {
            result.errors.push(`Bulk brand import failed: ${String(error)}`);
        }
        return result;
    }

    static async importModels(data: { name: string, brand: string, category?: string }[]): Promise<AdminImportResult> {
        const result = createImportResult();

        try {
            const { categoryMap, brandMap } = await buildImportLookupMaps();

            const ops: unknown[] = [];

            for (const item of data) {
                const brandRecord = brandMap.get(item.brand.toLowerCase());
                if (!brandRecord) {
                    result.errors.push(`Brand '${item.brand}' not found for model '${item.name}'`);
                    result.failed++;
                    continue;
                }

                let categoryId = item.category ? categoryMap.get(item.category.toLowerCase()) : null;
                if (!categoryId && brandRecord.categoryIds?.length) {
                    categoryId = brandRecord.categoryIds[0];
                }

                if (!categoryId) {
                    result.errors.push(`Model '${item.name}': Could not determine category.`);
                    result.failed++;
                    continue;
                }

                ops.push({
                    updateOne: {
                        filter: { name: item.name, brandId: brandRecord._id },
                        update: {
                            $set: {
                                name: item.name,
                                brandId: brandRecord._id,
                                categoryId: categoryId,
                                categoryIds: [categoryId],
                                isActive: true,
                                approvalStatus: CATALOG_APPROVAL_STATUS.APPROVED
                            }
                        },
                        upsert: true
                    }
                });
            }

            if (ops.length > 0) {

                const bulkRes = await Model.bulkWrite(ops as Parameters<typeof Model.bulkWrite>[0]);
                result.success = countImportedRecords(bulkRes);
            }
            await CatalogOrchestrator.invalidateCatalogCache();
        } catch (error) {
            result.errors.push(`Bulk model import failed: ${String(error)}`);
        }
        return result;
    }
}
