/**
 * brands-models-expansion.seed.ts
 *
 * PURPOSE:
 *   Comprehensive 6-year catalog expansion (2020–2026).
 *   Adds missing models to existing brands across existing active categories:
 *     - Drones: all 16 DB brands (2020–2026)
 *     - Laptops: Apple (Intel 2020 + M1-M4), Dell, HP, ASUS, Lenovo, Acer, MSI, etc.
 *     - Mobiles: Apple (iPhone 12-16e), Samsung (S20-S25, Note 20, Z Fold/Flip, A/M/F series),
 *       OnePlus, Google Pixel, Xiaomi, Redmi, POCO, Realme, Vivo, iQOO, OPPO, Motorola,
 *       Nokia, Nothing, Infinix, Tecno, Lava, Honor, Huawei (2020–2026)
 *     - Tablets: Apple (iPad 8th-10th, Air 4-M2, mini 6-7, Pro M1-M4), Samsung (Tab S6 Lite-S10, Tab A7-A9),
 *       Lenovo, Xiaomi, Realme, OnePlus, Amazon, TCL, Microsoft, Honor, Huawei, Acer
 *     - LED TVs: strictly uses Screen Size architecture (0 models created);
 *       links 25 major TV brands and ensures 12 standard screen sizes.
 *
 * GOVERNANCE RULES ENFORCED:
 *   - Strictly existing categories only: Mobiles, Laptops, Tablets, Drones, LED TVs.
 *   - Each model -> exactly one brand + exactly one category.
 *   - Multi-category brands: merged idempotently via CatalogImportService.importBrands.
 *   - Zero models for LED TVs (hasScreenSizes: true).
 *   - All inserts run with upsert via CatalogImportService (idempotent, no duplicates).
 */

import { DRONE_MODELS } from './droneModels';
import { LAPTOP_MODELS } from './laptopModels';
import { MOBILE_MODELS } from './mobileModels';
import { TABLET_MODELS } from './tabletModels';
import { CatalogImportService } from '@esparex/core';
import { CatalogSeedService } from '@esparex/core';
import { logger } from '@esparex/core';

// ─────────────────────────────────────────────────────────────────────────────
// 1. Multi-Category Brands to Link
// ─────────────────────────────────────────────────────────────────────────────

const MULTI_CATEGORY_BRANDS: { name: string; categories: string[] }[] = [
    // TV brands to link to LED TVs
    { name: 'Samsung', categories: ['LED TVs', 'Mobiles', 'Laptops', 'Tablets'] },
    { name: 'LG', categories: ['LED TVs', 'Laptops'] },
    { name: 'Sony', categories: ['LED TVs', 'Mobiles'] },
    { name: 'TCL', categories: ['LED TVs', 'Tablets'] },
    { name: 'Panasonic', categories: ['LED TVs', 'Laptops'] },
    { name: 'OnePlus', categories: ['LED TVs', 'Mobiles', 'Tablets'] },
    { name: 'Nokia', categories: ['LED TVs', 'Mobiles'] },
    { name: 'Redmi', categories: ['LED TVs', 'Mobiles', 'Tablets'] },
    { name: 'Xiaomi', categories: ['LED TVs', 'Mobiles', 'Laptops', 'Tablets'] },
    { name: 'Realme', categories: ['LED TVs', 'Mobiles', 'Tablets'] },
    { name: 'Motorola', categories: ['LED TVs', 'Mobiles'] },
    { name: 'Toshiba', categories: ['LED TVs', 'Laptops'] },

    // Laptop brands
    { name: 'Lenovo', categories: ['Laptops', 'Tablets'] },
    { name: 'Asus', categories: ['Laptops', 'Mobiles'] },
    { name: 'Acer', categories: ['Laptops', 'Tablets'] },
    { name: 'Microsoft', categories: ['Laptops', 'Tablets'] },
    { name: 'Huawei', categories: ['Laptops', 'Mobiles', 'Tablets'] },
    { name: 'Honor', categories: ['Laptops', 'Mobiles', 'Tablets'] },

    // Mobile / Tablet brands
    { name: 'Google', categories: ['Mobiles', 'Tablets'] },
    { name: 'Apple', categories: ['Mobiles', 'Laptops', 'Tablets'] },
    { name: 'Dell', categories: ['Laptops'] },
    { name: 'HP', categories: ['Laptops'] },
    { name: 'MSI', categories: ['Laptops'] },
    { name: 'Razer', categories: ['Laptops'] },
    { name: 'Gigabyte', categories: ['Laptops'] },
];

/** Screen sizes missing from the DB (existing: 32, 40, 43, 50, 55, 65, 75, 85). */
const MISSING_TV_SIZES = [
    { size: '42"', value: 42 },
    { size: '48"', value: 48 },
    { size: '77"', value: 77 },
    { size: '86"', value: 86 },
];

function categoryModels(category: string, groups: [string, string[]][]) {
    return groups.flatMap(([brand, names]) => names.map(name => ({ name, brand, category })));
}

export async function seedBrandsModelsExpansion(): Promise<void> {
    logger.info('🌱 Starting comprehensive 2020–2026 brands-models-expansion seed...');

    // ── Step 1: Link multi-category brands ────────────────────────────────────
    logger.info('🔗 Step 1: Linking multi-category brands to their respective categories...');
    const brandData = MULTI_CATEGORY_BRANDS.map(b => ({
        name: b.name,
        categories: b.categories,
    }));
    const brandResult = await CatalogImportService.importBrands(brandData);
    logger.info(`   Brands updated/linked: ${brandResult.success}, failed: ${brandResult.failed}`);
    if (brandResult.errors.length) logger.warn('   Errors:', brandResult.errors);

    // ── Step 2: LED TVs — ensure standard screen sizes ────────────────────────
    // P1-8: screen-size write path relocated behind the catalog domain.
    logger.info('📺 Step 2: Ensuring LED TV screen sizes (42", 48", 77", 86")...');
    await CatalogSeedService.ensureScreenSizes('led-tvs', MISSING_TV_SIZES);
    logger.info(`   Screen sizes ensured: ${MISSING_TV_SIZES.map(s => s.size).join(', ')}`);

    // ── Step 3: Drones — add 2020–2026 models ─────────────────────────────────
    logger.info('🚁 Step 3: Adding Drone models (2020–2026 across 16 brands)...');
    const droneData = categoryModels('Drones', DRONE_MODELS);
    const droneResult = await CatalogImportService.importModels(droneData);
    logger.info(`   Drone models processed: ${droneResult.success}, failed: ${droneResult.failed}`);
    if (droneResult.errors.length) logger.warn('   Errors:', droneResult.errors);

    // ── Step 4: Laptops — add 2020–2026 models ────────────────────────────────
    logger.info('💻 Step 4: Adding Laptop models (2020–2026)...');
    const laptopData = categoryModels('Laptops', LAPTOP_MODELS);
    const laptopResult = await CatalogImportService.importModels(laptopData);
    logger.info(`   Laptop models processed: ${laptopResult.success}, failed: ${laptopResult.failed}`);
    if (laptopResult.errors.length) logger.warn('   Errors:', laptopResult.errors);

    // ── Step 5: Mobiles — add 2020–2026 models ────────────────────────────────
    logger.info('📱 Step 5: Adding Mobile models (2020–2026)...');
    const mobileData = categoryModels('Mobiles', MOBILE_MODELS);
    const mobileResult = await CatalogImportService.importModels(mobileData);
    logger.info(`   Mobile models processed: ${mobileResult.success}, failed: ${mobileResult.failed}`);
    if (mobileResult.errors.length) logger.warn('   Errors:', mobileResult.errors);

    // ── Step 6: Tablets — add 2020–2026 models ────────────────────────────────
    logger.info('📟 Step 6: Adding Tablet models (2020–2026)...');
    const tabletData = categoryModels('Tablets', TABLET_MODELS);
    const tabletResult = await CatalogImportService.importModels(tabletData);
    logger.info(`   Tablet models processed: ${tabletResult.success}, failed: ${tabletResult.failed}`);
    if (tabletResult.errors.length) logger.warn('   Errors:', tabletResult.errors);

    // ── Summary ───────────────────────────────────────────────────────────────
    const totalModels =
        droneResult.success +
        laptopResult.success +
        mobileResult.success +
        tabletResult.success;

    logger.info('');
    logger.info('✅ 2020–2026 brands-models-expansion seed complete.');
    logger.info(`   Multi-category brands processed: ${brandResult.success}`);
    logger.info(`   Screen sizes verified:           ${MISSING_TV_SIZES.length}`);
    logger.info(`   Drone models:                    ${droneResult.success}`);
    logger.info(`   Laptop models:                   ${laptopResult.success}`);
    logger.info(`   Mobile models:                   ${mobileResult.success}`);
    logger.info(`   Tablet models:                   ${tabletResult.success}`);
    logger.info(`   Total models processed:          ${totalModels}`);
}
