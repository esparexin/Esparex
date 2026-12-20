import { requireObjectId } from '../../../../utils/idUtils';
import type mongoose from 'mongoose';
import Category from '../../../../models/Category';
import Brand from '../../../../models/Brand';
import Model from '../../../../models/Model';
import { CatalogOrchestrator } from '../services/CatalogOrchestrator';
import { CATALOG_APPROVAL_STATUS } from '@esparex/contracts';
import { escapeRegExp } from '../../../../utils/stringUtils';
import { type ImportResult } from './catalogImportServiceTypes';

export async function seedDevices(devices: { type: string, brand: string, name: string, specs?: Record<string, unknown> }[]): Promise<ImportResult> {
    const result: ImportResult = { success: 0, failed: 0, errors: [] };

    try {
        const types = [...new Set(devices.map((d) => d.type))];
        const categoryMap: Record<string, mongoose.Types.ObjectId> = {};

        for (const type of types) {
            const slugMap: Record<string, string> = {
                smartphone: 'mobiles',
                tablet: 'tablets',
                laptop: 'laptops',
                tv: 'led-tvs',
                monitor: 'monitors',
            };
            const nameMap: Record<string, string> = {
                smartphone: 'Mobiles',
                tablet: 'Tablets',
                laptop: 'Laptops',
                tv: 'LED TVs',
                monitor: 'Monitors',
            };
            const slug = slugMap[type.toLowerCase()] ?? (type.toLowerCase().endsWith('s') ? type.toLowerCase() : `${type.toLowerCase()}s`);
            const name = nameMap[type.toLowerCase()] ?? (type.charAt(0).toUpperCase() + type.slice(1) + (type.toLowerCase().endsWith('s') ? '' : 's'));

            const hasScreenSizes = ['tv', 'monitor'].includes(type.toLowerCase());

            const cat = await Category.findOneAndUpdate(
                { slug },
                { name, slug, isActive: true, hasScreenSizes },
                { upsert: true, returnDocument: 'after' }
            );
            categoryMap[type.toLowerCase()] = cat._id;
        }

        // Seed devices is more complex for bulk due to brand-model dependency.
        // Keeping it sequential for now since it's a internal seeder, not a high-volume public import.
        for (const device of devices) {
            if (!device || typeof device !== 'object') continue;

            const rawName = typeof device.name === 'string' ? device.name.trim() : '';
            const rawBrand = typeof device.brand === 'string' ? device.brand.trim() : '';
            const rawType = typeof device.type === 'string' ? device.type.toLowerCase().trim() : '';

            if (!rawName || !rawBrand || !rawType) continue;

            const catId = categoryMap[rawType];
            if (!catId) continue;

            const brandSlug = rawBrand.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
            const escapedBrand = escapeRegExp(rawBrand);

            const brand = await Brand.findOneAndUpdate(
                { name: { $regex: new RegExp('^' + escapedBrand + '$', 'i') } },
                {
                    $setOnInsert: {
                        name: rawBrand,
                        slug: brandSlug,
                        isActive: true,
                        approvalStatus: CATALOG_APPROVAL_STATUS.APPROVED,
                        categoryId: catId
                    },
                    $set: {
                        categoryId: catId
                    },
                    $addToSet: { categoryIds: catId }
                },
                { upsert: true, returnDocument: 'after' }
            );

            if (!brand || !brand._id) continue;
            const safeBrandId = requireObjectId(brand._id.toString());

            const safeSpecs: Record<string, string | number | boolean> = {};
            if (device.specs && typeof device.specs === 'object' && !Array.isArray(device.specs)) {
                for (const [key, val] of Object.entries(device.specs)) {
                    if (typeof key === 'string' && !key.startsWith('$') && !key.includes('.')) {
                        if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
                            safeSpecs[key] = val;
                        }
                    }
                }
            }

            await Model.findOneAndUpdate(
                { name: { $eq: rawName }, brandId: { $eq: safeBrandId } },
                {
                    name: rawName,
                    brandId: safeBrandId,
                    categoryId: catId,
                    categoryIds: [catId],
                    isActive: true,
                    approvalStatus: CATALOG_APPROVAL_STATUS.APPROVED,
                    specifications: safeSpecs
                },
                { upsert: true, returnDocument: 'after' }
            );

            result.success++;
        }

        await CatalogOrchestrator.invalidateCatalogCache();
    } catch (error) {
        result.errors.push(`Device seeding failed: ${String(error)}`);
    }
    return result;
}
