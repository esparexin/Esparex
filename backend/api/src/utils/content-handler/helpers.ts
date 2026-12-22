import { catalogResponseSchemas } from '@esparex/contracts';
import { createHash } from 'node:crypto';
import type { Document, Model } from 'mongoose';
import { Request } from 'express';
import { logger } from '@esparex/core';
import { getAdminConnection, getUserConnection } from '@esparex/core';
import { castCatalogQueryIds, summarizeCatalogReadDiff, recordCatalogReadDiff } from '@esparex/core';

export const CATALOG_MODELS = Object.keys(catalogResponseSchemas);

export const catalogDigest = (value: unknown) =>
    createHash('sha256').update(JSON.stringify(value)).digest('hex');

// Controllers consume scope parameters before pagination. Include the resolved Mongo
// filter as well as request options so slug resolution and admin filters survive.
export function catalogListKey(req: Request, model: string, scope: {
    admin: boolean;
    adminReads: boolean;
    atlas: boolean;
    filter: Record<string, unknown>;
    params: Record<string, unknown>;
}) {
    const { admin, adminReads, atlas, filter, params } = scope;
    const identity = catalogDigest({
        path: req.path, atlas, filter,
        params: Object.keys(params).sort().map(key => [key, params[key]]),
        page: req.query.page, limit: req.query.limit, includeDeleted: req.query.includeDeleted,
    });
    return `catalog:list:${model.toLowerCase()}:v2:${admin ? 'admin' : 'public'}:${adminReads ? 'admin-read' : 'user-read'}:${identity}`;
}

const ensureAdminCatalogModel = <T>(model: Model<T>): Model<T> => {
    const adminConn = getAdminConnection();
    const userConn = getUserConnection();
    for (const modelName of CATALOG_MODELS) {
        const userModel = userConn.models[modelName] as Model<Document> | undefined;
        if (userModel && !adminConn.models[modelName]) adminConn.model(modelName, userModel.schema, userModel.collection.name);
    }
    return (adminConn.models[model.modelName] as Model<T> | undefined) || adminConn.model<T>(model.modelName, model.schema, model.collection.name);
};

const readAdminCatalogPage = async <T>(params: {
    model: Model<T>; query: Record<string, unknown>; sort: Record<string, 1 | -1>; skip: number; limit: number; populate?: unknown; select?: string; includeDeleted?: boolean;
}) => {
    const adminModel = ensureAdminCatalogModel(params.model);
    const adminQuery = castCatalogQueryIds(params.query) as Record<string, unknown>;
    const findQuery = adminModel.find(adminQuery).skip(params.skip).limit(params.limit).sort(params.sort);
    if (params.includeDeleted) findQuery.setOptions({ withDeleted: true });
    if (params.populate) (findQuery as { populate: (p: unknown) => unknown }).populate(params.populate);
    if (params.select) findQuery.select(params.select);
    const countQuery = adminModel.countDocuments(adminQuery);
    if (params.includeDeleted) countQuery.setOptions({ withDeleted: true });
    return Promise.all([findQuery, countQuery]);
};

export const tryAdminCatalogReadSwitch = async <T>(params: {
    req: Request; model: Model<T>; query: Record<string, unknown>; sort: Record<string, 1 | -1>; skip: number; limit: number; populate?: unknown; select?: string; includeDeleted?: boolean; transformResponse?: (items: unknown[]) => unknown | Promise<unknown>; userItems: unknown[]; userTotal: number;
}): Promise<{ items: unknown[]; total: number } | null> => {
    try {
        const [adminItems, adminTotal] = await readAdminCatalogPage({ model: params.model, query: params.query, sort: params.sort, skip: params.skip, limit: params.limit, populate: params.populate, select: params.select, includeDeleted: params.includeDeleted });
        const rai = params.transformResponse ? await params.transformResponse(adminItems as unknown[]) : adminItems as unknown[];
        if (!Array.isArray(rai)) return null;
        const diff = summarizeCatalogReadDiff(params.userItems as Record<string, unknown>[], rai as Record<string, unknown>[]);
        if (!diff.mismatch && params.userTotal === adminTotal) return { items: rai, total: adminTotal };
        await recordCatalogReadDiff({ modelName: params.model.modelName, query: params.query, userRows: params.userItems as Record<string, unknown>[], adminRows: rai as Record<string, unknown>[], requestPath: params.req.originalUrl || params.req.path, requestMethod: params.req.method });
        logger.warn('[CatalogReadSwitch] Falling back', { requestPath: params.req.originalUrl || params.req.path, modelName: params.model.modelName, userTotal: params.userTotal, adminTotal, summary: diff.summary });
        return null;
    } catch (error) {
        logger.warn('[CatalogReadSwitch] Admin read failed', { requestPath: params.req.originalUrl || params.req.path, modelName: params.model.modelName, error: error instanceof Error ? error.message : String(error) });
        return null;
    }
};

export const parseSortQuery = (rawSort: unknown, defaultSort: Record<string, 1 | -1>): Record<string, 1 | -1> => {
    if (typeof rawSort !== 'string' || rawSort.trim().length === 0) return defaultSort;
    const sort: Record<string, 1 | -1> = {};
    for (const segment of rawSort.split(',').map((s) => s.trim()).filter(Boolean)) {
        const dir: 1 | -1 = segment.startsWith('-') ? -1 : 1;
        const field = segment.replace(/^-/, '');
        if (!/^[a-zA-Z0-9_.]+$/.test(field)) continue;
        sort[field] = dir;
    }
    return Object.keys(sort).length > 0 ? sort : defaultSort;
};
