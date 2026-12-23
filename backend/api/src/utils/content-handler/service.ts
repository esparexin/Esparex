import { catalogCollection, catalogResponseSchemas, resourcePage } from "@esparex/contracts";
import { respond, sendSuccessResponse, sendPaginatedResponse } from "../respond";
import { Request, Response } from 'express';
import type { Document, Model } from 'mongoose';
import { LISTING_TYPE_VALUES, ListingTypeValue } from "@esparex/contracts";
import { normalizeRole, isAdminRole } from '@esparex/core';
import { getPaginationParams, sendAdminError } from '../adminBaseController';
import { getCache, setCache, CACHE_TTLS } from '@esparex/core';
import { FeatureFlag, isEnabled } from '@esparex/core';
import { buildRegexSearchClauses, rankCatalogSearchResults, recordCatalogSearchTelemetry, shouldSuppressAutocomplete, tryAtlasCatalogSearch } from '@esparex/core';
import { runCatalogShadowRead } from '@esparex/core';
import type { ContentOptions } from './types';
import { catalogDigest, catalogListKey, CATALOG_MODELS, parseSortQuery, tryAdminCatalogReadSwitch } from './helpers';

const AF = new Set(['status','isActive','categoryId','categoryIds','brandId','modelId','parentModelId','variantOfModelId','variantModelId','type','needsReview','suggestedBy','createdBy','listingType']);
const IG = new Set(['page','limit','q','search','includeDeleted','sort','order','tab','view']);

export async function handlePaginatedContent<T extends Document>(req: Request, res: Response, model: Model<T>, options: ContentOptions = {}) {
    try {
        const user = (req as { user?: { role?: unknown } }).user;
        const role = normalizeRole(user?.role as string | undefined);
        const isAdmin = Boolean((req as { admin?: unknown }).admin) || isAdminRole(role);
        const isUrlAdmin = req.originalUrl.includes('/admin');
        const { searchFields = ['name'], defaultSort = { name: 1 }, publicQuery = { isActive: true }, adminQuery = {}, populate, select, transformResponse, queryParams } = options;
        const eq = (queryParams || req.query) as Record<string, unknown>;
        const name = model.modelName;
        const key = CATALOG_MODELS.find((entry): entry is keyof typeof catalogResponseSchemas => entry === name);
        if (!key) throw new Error("Missing catalog response contract");
        const schema = catalogResponseSchemas[key];
        const collection = catalogCollection(schema);
        const pageSchema = resourcePage(schema);
        const admin = isAdmin && isUrlAdmin;
        const uACR = await isEnabled(FeatureFlag.USE_ADMIN_CATALOG_READS);
        const uACS = await isEnabled(FeatureFlag.ENABLE_ATLAS_CATALOG_SEARCH);
        const ck = catalogListKey(req, name, {
            admin, adminReads: uACR, atlas: uACS, filter: admin ? adminQuery : publicQuery, params: eq,
        });
        const send = async (data: unknown, source: 'cache' | 'query' | 'empty') => {
            const payload = respond(data, collection);
            if (source === 'cache') {
                const etag = `W/"${catalogDigest(payload)}"`;
                res.setHeader('ETag', etag);
                if (req.headers['if-none-match'] === etag) return res.status(304).end();
            }
            if (source === 'query' && ck) await setCache(ck, payload, CACHE_TTLS.CATEGORIES);
            if (admin && !Array.isArray(payload) && "items" in payload) {
                const { items, page, limit, total } = payload;
                if (!page || !limit || total === undefined) throw new Error('Invalid catalog pagination');
                return sendPaginatedResponse(res, { items, page, limit, total }, pageSchema);
            }
            return sendSuccessResponse(res, payload);
        };
        const cached = ck ? await getCache(ck) : null;
        if (cached != null) return await send(cached, 'cache');

        if (admin) {
            const { page, limit, skip } = getPaginationParams(req);
            const rs = eq.q || eq.search; const sv = Array.isArray(rs) ? rs[0] : rs;
            const st = Date.now(); const search = typeof sv === 'string' ? (sv as string).trim().slice(0, 120) : '';
            const incDel = eq.includeDeleted === 'true';
            if (search && limit <= 50 && shouldSuppressAutocomplete({ key: req.ip || 'admin', search, limit })) return await send({ items: [], total: 0, page, limit }, 'empty');
            const q: Record<string, unknown> = { ...adminQuery };
            if (!incDel && !('isDeleted' in q)) q.isDeleted = { $ne: true };
            if (search && searchFields.length > 0) q.$or = buildRegexSearchClauses(search, searchFields);
            const paths = (model.schema as { paths?: Record<string, unknown> })?.paths;
            Object.entries(eq).forEach(([k, v]) => {
                if (IG.has(k) || !AF.has(k) || v === 'all' || v === '' || v === undefined) return;
                let tk = k;
                if (k === 'categoryId' && paths && 'categoryIds' in paths) tk = 'categoryIds';
                if (k === 'variantModelId' && paths && 'variantOfModelId' in paths) tk = 'variantOfModelId';
                if (q[tk] !== undefined) return;
                if (tk === 'status' && v === 'deleted' && q.isDeleted === true) return;
                let tv = v;
                if (tk === 'isActive') { if (v === 'true') tv = true; if (v === 'false') tv = false; }
                q[tk] = tv;
            });
            const asrt = Array.isArray(eq.sort) ? eq.sort[0] : eq.sort;
            const aSort = parseSortQuery(asrt, { createdAt: -1 });
            const ats = search && uACS ? await tryAtlasCatalogSearch({ model, query: q, search, searchFields, skip, limit }) : null;
            const efq = ats?.ids.length ? { ...q, _id: { $in: ats.ids } } : q;
            const fq = model.find(efq).skip(ats ? 0 : skip).limit(limit).sort(ats ? {} : aSort);
            if (incDel) fq.setOptions({ withDeleted: true });
            if (populate) (fq as { populate: (p: unknown) => unknown }).populate(populate);
            if (select) fq.select(select);
            const cq = model.countDocuments(q);
            if (incDel) cq.setOptions({ withDeleted: true });
            const [items, total] = await Promise.all([fq, cq]);
            const ri = transformResponse ? await transformResponse(items as unknown[]) : items;
            const rk = search && Array.isArray(ri) ? rankCatalogSearchResults(ri, search, searchFields, ats?.scores, { autocomplete: limit <= 50, collapseVariants: limit <= 50 }) : ri;
            if (search) recordCatalogSearchTelemetry({ search, latencyMs: Date.now() - st, resultCount: Array.isArray(rk) ? rk.length : 0, autocomplete: limit <= 50 });
            if (uACR && Array.isArray(rk)) {
                const ar = await tryAdminCatalogReadSwitch<T>({ req, model, query: q, sort: aSort, skip, limit, populate, select, includeDeleted: incDel, transformResponse, userItems: rk, userTotal: total });
                if (ar) {
                    const result = { items: ar.items, total: ar.total, page, limit };
                    return await send(result, 'query');
                }
            }
            if (!uACR && Array.isArray(rk)) void runCatalogShadowRead({ modelName: model.modelName, query: q, sort: aSort, skip, limit, userRows: rk as Record<string, unknown>[], requestPath: req.originalUrl || req.path, requestMethod: req.method });
            if (!Array.isArray(rk)) { return await send(rk, 'query'); }
            const p = { items: rk, total, page, limit };
            return await send(p, 'query');
        }

        // Public view
        const rp = eq.page; const rl = eq.limit;
        const rsv = eq.q || eq.search; const rs2 = Array.isArray(rsv) ? rsv[0] : rsv;
        const rso = Array.isArray(eq.sort) ? eq.sort[0] : eq.sort;
        const pp = parseInt(String(rp || '1')); const pl2 = parseInt(String(rl || '100'));
        const page = Number.isFinite(pp) && pp > 0 ? pp : 1;
        const limit = Math.min(Math.max(Number.isFinite(pl2) && pl2 > 0 ? pl2 : 100, 1), 100);
        const st2 = Date.now(); const search = typeof rs2 === 'string' ? rs2.trim().slice(0, 120) : '';
        const sort = parseSortQuery(rso, defaultSort);
        if (search && limit <= 50 && shouldSuppressAutocomplete({ key: req.ip || 'public', search, limit })) return await send({ items: [], total: 0 }, 'empty');
        const q: Record<string, unknown> = { ...publicQuery };
        if (search && searchFields.length > 0) q.$or = buildRegexSearchClauses(search, searchFields);
        if (typeof eq.listingType === 'string' && LISTING_TYPE_VALUES.includes(eq.listingType as ListingTypeValue)) q.listingType = eq.listingType;
        const ats = search && uACS ? await tryAtlasCatalogSearch({ model, query: q, search, searchFields, skip: (page - 1) * limit, limit }) : null;
        const efq = ats?.ids.length ? { ...q, _id: { $in: ats.ids } } : q;
        const fq = model.find(efq).skip(ats ? 0 : (page - 1) * limit).limit(limit).sort(ats ? {} : sort);
        if (populate) (fq as { populate: (p: unknown) => unknown }).populate(populate);
        if (select) fq.select(select);
        const [items, total] = await Promise.all([fq, model.countDocuments(q)]);
        const ri = transformResponse ? await transformResponse(items as unknown[]) : items;
        const rk = search && Array.isArray(ri) ? rankCatalogSearchResults(ri, search, searchFields, ats?.scores, { autocomplete: limit <= 50, collapseVariants: limit <= 50 }) : ri;
        if (search) recordCatalogSearchTelemetry({ search, latencyMs: Date.now() - st2, resultCount: Array.isArray(rk) ? rk.length : 0, autocomplete: limit <= 50 });
        if (uACR && Array.isArray(rk)) {
            const ar = await tryAdminCatalogReadSwitch<T>({ req, model, query: q, sort, skip: (page - 1) * limit, limit, populate, select, transformResponse, userItems: rk, userTotal: total });
            if (ar) { const p = { items: ar.items, total: ar.total }; return await send(p, 'query'); }
        }
        if (!uACR && Array.isArray(rk)) void runCatalogShadowRead({ modelName: model.modelName, query: q, sort, skip: (page - 1) * limit, limit, userRows: rk as Record<string, unknown>[], requestPath: req.originalUrl || req.path, requestMethod: req.method });
        if (!Array.isArray(rk)) { return await send(rk, 'query'); }
        const p = { items: rk, total };
        return await send(p, 'query');
    } catch (error) { sendAdminError(req, res, error); }
}
