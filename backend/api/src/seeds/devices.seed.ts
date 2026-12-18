import { LAPTOP_AND_TV_DEVICES } from "./laptopAndTvDevices";

import { bulkImportService } from "@esparex/core";
import { logger } from "@esparex/core";

const DEVICE_SEED_DATA = [
    // ── Smartphones ─────────────────────────────────────────────────────────
    { type: 'smartphone', brand: 'Apple', name: 'iPhone 15 Pro Max', specs: { storage: '256GB', display: '6.7-inch' } },
    { type: 'smartphone', brand: 'Apple', name: 'iPhone 15 Pro', specs: { storage: '128GB', display: '6.1-inch' } },
    { type: 'smartphone', brand: 'Apple', name: 'iPhone 15', specs: { storage: '128GB', display: '6.1-inch' } },
    { type: 'smartphone', brand: 'Apple', name: 'iPhone 14 Pro', specs: { storage: '128GB', display: '6.1-inch' } },
    { type: 'smartphone', brand: 'Apple', name: 'iPhone 13', specs: { storage: '128GB', display: '6.1-inch' } },

    { type: 'smartphone', brand: 'Samsung', name: 'Galaxy S24 Ultra', specs: { storage: '256GB', display: '6.8-inch' } },
    { type: 'smartphone', brand: 'Samsung', name: 'Galaxy S24', specs: { storage: '128GB', display: '6.2-inch' } },
    { type: 'smartphone', brand: 'Samsung', name: 'Galaxy Z Fold5', specs: { storage: '256GB', display: '7.6-inch' } },
    { type: 'smartphone', brand: 'Samsung', name: 'Galaxy Z Flip5', specs: { storage: '256GB', display: '6.7-inch' } },
    { type: 'smartphone', brand: 'Samsung', name: 'Galaxy A55', specs: { storage: '128GB', display: '6.6-inch' } },

    { type: 'smartphone', brand: 'Google', name: 'Pixel 8 Pro', specs: { storage: '128GB', display: '6.7-inch' } },
    { type: 'smartphone', brand: 'Google', name: 'Pixel 8', specs: { storage: '128GB', display: '6.2-inch' } },
    { type: 'smartphone', brand: 'Google', name: 'Pixel 7a', specs: { storage: '128GB', display: '6.1-inch' } },

    { type: 'smartphone', brand: 'OnePlus', name: 'OnePlus 12', specs: { storage: '256GB', display: '6.82-inch' } },
    { type: 'smartphone', brand: 'OnePlus', name: 'OnePlus 12R', specs: { storage: '128GB', display: '6.78-inch' } },
    { type: 'smartphone', brand: 'OnePlus', name: 'OnePlus Nord 3', specs: { storage: '128GB', display: '6.74-inch' } },

    { type: 'smartphone', brand: 'Xiaomi', name: 'Xiaomi 14 Ultra', specs: { storage: '512GB', display: '6.73-inch' } },
    { type: 'smartphone', brand: 'Xiaomi', name: 'Xiaomi 14', specs: { storage: '256GB', display: '6.36-inch' } },
    { type: 'smartphone', brand: 'Xiaomi', name: 'Xiaomi 13T Pro', specs: { storage: '256GB', display: '6.67-inch' } },

    { type: 'smartphone', brand: 'Redmi', name: 'Redmi Note 13 Pro+', specs: { storage: '256GB', display: '6.67-inch' } },
    { type: 'smartphone', brand: 'Redmi', name: 'Redmi Note 13', specs: { storage: '128GB', display: '6.67-inch' } },
    { type: 'smartphone', brand: 'Redmi', name: 'Redmi 13C', specs: { storage: '128GB', display: '6.74-inch' } },

    { type: 'smartphone', brand: 'Poco', name: 'Poco F6 Pro', specs: { storage: '256GB', display: '6.67-inch' } },
    { type: 'smartphone', brand: 'Poco', name: 'Poco X6 Pro', specs: { storage: '256GB', display: '6.67-inch' } },

    { type: 'smartphone', brand: 'Realme', name: 'Realme GT 5 Pro', specs: { storage: '256GB', display: '6.78-inch' } },
    { type: 'smartphone', brand: 'Realme', name: 'Realme 12 Pro+', specs: { storage: '256GB', display: '6.7-inch' } },
    { type: 'smartphone', brand: 'Realme', name: 'Realme Narzo 60', specs: { storage: '128GB', display: '6.43-inch' } },

    { type: 'smartphone', brand: 'Vivo', name: 'Vivo X100 Pro', specs: { storage: '256GB', display: '6.78-inch' } },
    { type: 'smartphone', brand: 'Vivo', name: 'Vivo V30 Pro', specs: { storage: '256GB', display: '6.78-inch' } },
    { type: 'smartphone', brand: 'Vivo', name: 'Vivo Y100', specs: { storage: '128GB', display: '6.38-inch' } },

    { type: 'smartphone', brand: 'Oppo', name: 'Oppo Find X7 Ultra', specs: { storage: '256GB', display: '6.82-inch' } },
    { type: 'smartphone', brand: 'Oppo', name: 'Oppo Reno 11 Pro', specs: { storage: '256GB', display: '6.74-inch' } },
    { type: 'smartphone', brand: 'Oppo', name: 'Oppo A79', specs: { storage: '128GB', display: '6.72-inch' } },

    { type: 'smartphone', brand: 'Motorola', name: 'Motorola Edge 50 Pro', specs: { storage: '256GB', display: '6.7-inch' } },
    { type: 'smartphone', brand: 'Motorola', name: 'Moto G84', specs: { storage: '256GB', display: '6.55-inch' } },
    { type: 'smartphone', brand: 'Motorola', name: 'Moto G54', specs: { storage: '128GB', display: '6.5-inch' } },

    { type: 'smartphone', brand: 'Nokia', name: 'Nokia G42', specs: { storage: '128GB', display: '6.56-inch' } },
    { type: 'smartphone', brand: 'Nokia', name: 'Nokia C32', specs: { storage: '64GB', display: '6.52-inch' } },

    { type: 'smartphone', brand: 'Huawei', name: 'Huawei Pura 70 Pro', specs: { storage: '256GB', display: '6.8-inch' } },
    { type: 'smartphone', brand: 'Huawei', name: 'Huawei Nova 12', specs: { storage: '256GB', display: '6.88-inch' } },

    { type: 'smartphone', brand: 'Honor', name: 'Honor Magic6 Pro', specs: { storage: '512GB', display: '6.8-inch' } },
    { type: 'smartphone', brand: 'Honor', name: 'Honor 90', specs: { storage: '256GB', display: '6.78-inch' } },

    { type: 'smartphone', brand: 'Infinix', name: 'Infinix Zero 30', specs: { storage: '256GB', display: '6.78-inch' } },
    { type: 'smartphone', brand: 'Infinix', name: 'Infinix Hot 40 Pro', specs: { storage: '256GB', display: '6.78-inch' } },

    { type: 'smartphone', brand: 'Tecno', name: 'Tecno Phantom V Fold', specs: { storage: '256GB', display: '7.85-inch' } },
    { type: 'smartphone', brand: 'Tecno', name: 'Tecno Camon 30 Pro', specs: { storage: '256GB', display: '6.77-inch' } },

    { type: 'smartphone', brand: 'iQOO', name: 'iQOO 12', specs: { storage: '256GB', display: '6.78-inch' } },
    { type: 'smartphone', brand: 'iQOO', name: 'iQOO Neo 9 Pro', specs: { storage: '256GB', display: '6.78-inch' } },

    { type: 'smartphone', brand: 'Nothing', name: 'Nothing Phone (2)', specs: { storage: '256GB', display: '6.7-inch' } },
    { type: 'smartphone', brand: 'Nothing', name: 'Nothing Phone (2a)', specs: { storage: '128GB', display: '6.7-inch' } },

    { type: 'smartphone', brand: 'Asus', name: 'Asus ROG Phone 8 Pro', specs: { storage: '512GB', display: '6.78-inch' } },
    { type: 'smartphone', brand: 'Asus', name: 'Asus Zenfone 10', specs: { storage: '256GB', display: '5.9-inch' } },

    { type: 'smartphone', brand: 'Sony', name: 'Xperia 1 VI', specs: { storage: '256GB', display: '6.5-inch' } },
    { type: 'smartphone', brand: 'Sony', name: 'Xperia 5 V', specs: { storage: '128GB', display: '6.1-inch' } },

    { type: 'smartphone', brand: 'HTC', name: 'HTC U23 Pro', specs: { storage: '256GB', display: '6.76-inch' } },

    { type: 'smartphone', brand: 'BlackBerry', name: 'BlackBerry KEY2', specs: { storage: '64GB', display: '4.5-inch' } },

    { type: 'smartphone', brand: 'Lava', name: 'Lava Blaze 2', specs: { storage: '128GB', display: '6.5-inch' } },
    { type: 'smartphone', brand: 'Micromax', name: 'Micromax In 2c', specs: { storage: '64GB', display: '6.52-inch' } },
    { type: 'smartphone', brand: 'Karbonn', name: 'Karbonn Titanium S9 Lite', specs: { storage: '32GB', display: '5.5-inch' } },
    { type: 'smartphone', brand: 'Gionee', name: 'Gionee G13 Pro', specs: { storage: '64GB', display: '6.5-inch' } },
    { type: 'smartphone', brand: 'Meizu', name: 'Meizu 21 Pro', specs: { storage: '256GB', display: '6.79-inch' } },
    { type: 'smartphone', brand: 'ZTE', name: 'ZTE Axon 50 Ultra', specs: { storage: '256GB', display: '6.8-inch' } },

    // ── Tablets ──────────────────────────────────────────────────────────────
    { type: 'tablet', brand: 'Apple', name: 'iPad Pro 13 (M4)', specs: { storage: '256GB', display: '13-inch' } },
    { type: 'tablet', brand: 'Apple', name: 'iPad Pro 11 (M4)', specs: { storage: '256GB', display: '11-inch' } },
    { type: 'tablet', brand: 'Apple', name: 'iPad Air 13 (M2)', specs: { storage: '128GB', display: '13-inch' } },
    { type: 'tablet', brand: 'Apple', name: 'iPad Air 11 (M2)', specs: { storage: '128GB', display: '11-inch' } },
    { type: 'tablet', brand: 'Apple', name: 'iPad (10th Gen)', specs: { storage: '64GB', display: '10.9-inch' } },
    { type: 'tablet', brand: 'Apple', name: 'iPad mini (6th Gen)', specs: { storage: '64GB', display: '8.3-inch' } },

    { type: 'tablet', brand: 'Samsung', name: 'Galaxy Tab S9 Ultra', specs: { storage: '256GB', display: '14.6-inch' } },
    { type: 'tablet', brand: 'Samsung', name: 'Galaxy Tab S9+', specs: { storage: '256GB', display: '12.4-inch' } },
    { type: 'tablet', brand: 'Samsung', name: 'Galaxy Tab S9 FE', specs: { storage: '128GB', display: '10.9-inch' } },
    { type: 'tablet', brand: 'Samsung', name: 'Galaxy Tab A9+', specs: { storage: '64GB', display: '11-inch' } },

    { type: 'tablet', brand: 'Microsoft', name: 'Surface Pro 9', specs: { storage: '128GB', display: '13-inch' } },
    { type: 'tablet', brand: 'Microsoft', name: 'Surface Go 3', specs: { storage: '64GB', display: '10.5-inch' } },

    { type: 'tablet', brand: 'Lenovo', name: 'Tab P12 Pro', specs: { storage: '128GB', display: '12.6-inch' } },
    { type: 'tablet', brand: 'Lenovo', name: 'Tab M10 Plus (3rd Gen)', specs: { storage: '64GB', display: '10.6-inch' } },
    { type: 'tablet', brand: 'Lenovo', name: 'Tab P11 Pro (2nd Gen)', specs: { storage: '128GB', display: '11.2-inch' } },

    { type: 'tablet', brand: 'Google', name: 'Pixel Tablet', specs: { storage: '128GB', display: '10.95-inch' } },

    { type: 'tablet', brand: 'Xiaomi', name: 'Xiaomi Pad 6 Pro', specs: { storage: '256GB', display: '11-inch' } },
    { type: 'tablet', brand: 'Xiaomi', name: 'Xiaomi Pad 6', specs: { storage: '128GB', display: '11-inch' } },

    { type: 'tablet', brand: 'Realme', name: 'Realme Pad 2', specs: { storage: '128GB', display: '11.5-inch' } },
    { type: 'tablet', brand: 'Realme', name: 'Realme Pad X', specs: { storage: '128GB', display: '10.95-inch' } },

    { type: 'tablet', brand: 'Huawei', name: 'MatePad Pro 13.2', specs: { storage: '256GB', display: '13.2-inch' } },
    { type: 'tablet', brand: 'Huawei', name: 'MatePad 11.5', specs: { storage: '128GB', display: '11.5-inch' } },

    { type: 'tablet', brand: 'Honor', name: 'Honor Pad 9', specs: { storage: '256GB', display: '12.1-inch' } },
    { type: 'tablet', brand: 'Honor', name: 'Honor Pad 8', specs: { storage: '128GB', display: '12-inch' } },

    { type: 'tablet', brand: 'Nokia', name: 'Nokia T21', specs: { storage: '64GB', display: '10.36-inch' } },

    { type: 'tablet', brand: 'Amazon', name: 'Fire HD 10 (2023)', specs: { storage: '32GB', display: '10.1-inch' } },
    { type: 'tablet', brand: 'Amazon', name: 'Fire HD 8 (2022)', specs: { storage: '32GB', display: '8-inch' } },

    { type: 'tablet', brand: 'Asus', name: 'Vivobook 13 Slate OLED', specs: { storage: '128GB', display: '13.3-inch' } },
    { type: 'tablet', brand: 'Asus', name: 'Zenpad 10', specs: { storage: '32GB', display: '10.1-inch' } },

    { type: 'tablet', brand: 'Acer', name: 'Chromebook Tab 10', specs: { storage: '32GB', display: '9.7-inch' } },

    { type: 'tablet', brand: 'TCL', name: 'TCL NXTPAPER 11', specs: { storage: '128GB', display: '11-inch' } },
    { type: 'tablet', brand: 'Alcatel', name: 'Alcatel 3T 10', specs: { storage: '16GB', display: '10.1-inch' } },
    { type: 'tablet', brand: 'Chuwi', name: 'Chuwi HiPad X Pro', specs: { storage: '128GB', display: '10.51-inch' } },

    ...LAPTOP_AND_TV_DEVICES,
];

export async function seedDevices() {
    logger.info("🌱 Seeding devices (Smartphones, Tablets, Laptops & TVs)...");
    const result = await bulkImportService.seedDevices(DEVICE_SEED_DATA);
    logger.info(`✅ Seeding completed: ${result.success} succeeded, ${result.failed} failed.`);
    if (result.errors.length > 0) {
        logger.warn("⚠️ Errors during seeding:", result.errors.slice(0, 5));
    }
}
