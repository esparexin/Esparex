import type { Model as MongooseModel } from 'mongoose';
import Category from '../../../../models/Category';
import Brand from '../../../../models/Brand';
import CatalogModel from '../../../../models/Model';
import SparePart from '../../../../models/SparePart';
import ServiceType from '../../../../models/ServiceType';
import ScreenSize from '../../../../models/ScreenSize';
import logger from '../../../../utils/logger';

// ─── Catalog-wide counts ──────────────────────────────────────────────────────
const CATALOG_COUNT_MAX_TIME_MS = 1500;

const CATALOG_COUNT_ESTIMATE_MAX_TIME_MS = 1000;

async function countCatalogCollectionSafely<T>(
    model: MongooseModel<T>,
    filter: Record<string, unknown>,
    hint?: Record<string, 1 | -1>
): Promise<number> {
    const modelName = model.modelName || 'Unknown';
    const countOptions: Record<string, unknown> = {
        maxTimeMS: CATALOG_COUNT_MAX_TIME_MS,
        ...(hint ? { hint } : {})
    };
    try {
        return await model.collection.countDocuments(filter, countOptions);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const isHintError = Boolean(hint) && /hint|index/i.test(message);
        if (isHintError) {
            try {
                return await model.collection.countDocuments(filter, { maxTimeMS: CATALOG_COUNT_MAX_TIME_MS });
            } catch (retryError) {
                logger.warn('[CatalogCounts] countDocuments retry without hint failed; using estimate', {
                    model: modelName,
                    error: retryError instanceof Error ? retryError.message : String(retryError)
                });
            }
        } else {
            logger.warn('[CatalogCounts] countDocuments failed; using estimate', { model: modelName, error: message });
        }
        return model.collection.estimatedDocumentCount({ maxTimeMS: CATALOG_COUNT_ESTIMATE_MAX_TIME_MS });
    }
}

export async function getCatalogEntityCounts() {
    const nonDeletedFilter = { isDeleted: { $ne: true } };
    const [categories, brands, models, spareParts, serviceTypes, screenSizes] = await Promise.all([
        countCatalogCollectionSafely(Category, nonDeletedFilter, { isDeleted: 1 }),
        countCatalogCollectionSafely(Brand, nonDeletedFilter, { isDeleted: 1 }),
        countCatalogCollectionSafely(CatalogModel, nonDeletedFilter, { isDeleted: 1 }),
        countCatalogCollectionSafely(SparePart, nonDeletedFilter, { isDeleted: 1 }),
        countCatalogCollectionSafely(ServiceType, nonDeletedFilter, { isDeleted: 1 }),
        countCatalogCollectionSafely(ScreenSize, nonDeletedFilter, { isDeleted: 1 })
    ]);
    return { categories, brands, models, spareParts, serviceTypes, screenSizes };
}
