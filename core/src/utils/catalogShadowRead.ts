import { FeatureFlag, isEnabled } from '../config/featureFlags';
import { getAdminConnection } from '../config/db';
import logger from './logger';
import { safeString, toCatalogStatus, type GenericDoc, summarizeCatalogReadDiff, castCatalogQueryIds } from './catalogReadSignature';

export { castCatalogQueryIds, summarizeCatalogReadDiff } from './catalogReadSignature';
const SHADOW_ENABLED_MODELS = new Set([
    'Category',
    'Brand',
    'Model',
    'ScreenSize',
    'ServiceType',
    'SparePart',
]);

const MODEL_TO_COLLECTION: Record<string, string> = {
    Category: 'categories',
    Brand: 'brands',
    Model: 'models',
    ScreenSize: 'screensizes',
    ServiceType: 'servicetypes',
    SparePart: 'spareparts',
};

const harmonizeAdminVisibilityQuery = (query: Record<string, unknown>): Record<string, unknown> => {
    const next: Record<string, unknown> = { ...query };
    const approvalStatus = safeString(next.approvalStatus);
    if (!approvalStatus) return next;

    delete next.approvalStatus;
    const status = toCatalogStatus(approvalStatus);
    const fallbackClause: Record<string, unknown> = { approvalStatus: { $exists: false } };
    if (status) {
        fallbackClause.status = status;
    }

    next.$and = [
        ...((Array.isArray(next.$and) ? next.$and : []) as Record<string, unknown>[]),
        {
            $or: [
                { approvalStatus },
                fallbackClause,
            ],
        },
    ];
    return next;
};

export const recordCatalogReadDiff = async (params: {
    modelName: string;
    query: Record<string, unknown>;
    userRows: GenericDoc[];
    adminRows: GenericDoc[];
    requestPath: string;
    requestMethod: string;
}): Promise<void> => {
    const diff = summarizeCatalogReadDiff(params.userRows, params.adminRows);
    if (!diff.mismatch) return;

    const adminConn = getAdminConnection();
    if (!adminConn.db) return;

    await adminConn.db.collection('catalog_shadow_read_diff_log').insertOne({
        requestPath: params.requestPath,
        requestMethod: params.requestMethod,
        modelName: params.modelName,
        query: params.query,
        userDbPayloadHash: diff.userHash,
        adminDbPayloadHash: diff.adminHash,
        mismatchSummary: diff.summary,
        userCount: diff.userCount,
        adminCount: diff.adminCount,
        createdAt: new Date(),
    });

    logger.warn('[CatalogShadowRead] Parity mismatch detected', {
        requestPath: params.requestPath,
        modelName: params.modelName,
        userCount: diff.userCount,
        adminCount: diff.adminCount,
    });
};

export const runCatalogShadowRead = async (params: {
    modelName: string;
    query: Record<string, unknown>;
    sort?: Record<string, 1 | -1>;
    skip?: number;
    limit?: number;
    userRows: GenericDoc[];
    requestPath: string;
    requestMethod: string;
}): Promise<void> => {
    if (!SHADOW_ENABLED_MODELS.has(params.modelName)) return;
    const enabled = await isEnabled(FeatureFlag.USE_ADMIN_CATALOG_READS);
    if (!enabled) return;

    const collectionName = MODEL_TO_COLLECTION[params.modelName];
    if (!collectionName) return;

    try {
        const adminConn = getAdminConnection();
        if (!adminConn.db) return;
        const adminQuery = harmonizeAdminVisibilityQuery(
            castCatalogQueryIds(params.query) as Record<string, unknown>
        );
        const cursor = adminConn.db.collection(collectionName).find(adminQuery);
        if (params.sort && Object.keys(params.sort).length > 0) cursor.sort(params.sort);
        if (typeof params.skip === 'number' && params.skip > 0) cursor.skip(params.skip);
        if (typeof params.limit === 'number' && params.limit > 0) cursor.limit(params.limit);
        const adminRows = await cursor.toArray();
        await recordCatalogReadDiff({
            requestPath: params.requestPath,
            requestMethod: params.requestMethod,
            modelName: params.modelName,
            query: params.query,
            userRows: params.userRows,
            adminRows: adminRows as GenericDoc[],
        });
    } catch (error) {
        logger.warn('[CatalogShadowRead] Failed', {
            modelName: params.modelName,
            requestPath: params.requestPath,
            error: error instanceof Error ? error.message : String(error),
        });
    }
};
