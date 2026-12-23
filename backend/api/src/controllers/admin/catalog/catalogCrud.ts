import { sendCatalogResource } from '../../../utils/respond';
import { getObjectIdParam } from '../../../utils/requestParams';
import { Request, Response } from 'express';
import { z } from 'zod';
import slugify from 'slugify';
import { nanoid } from 'nanoid';
import { sendErrorResponse as sendContractErrorResponse, sendCatalogError } from "../../../utils/errorResponse";
import { isDuplicateKeyError } from '@esparex/core';
import type { CatalogAdminEntity, CatalogAdminRepository } from './catalogPortRepositories';
import { logAdminAction, type LogAdminActionParams } from '../../../utils/adminLogger';
import { hasAdminAccess, sendValidationError, getEntityId } from './catalogRequestHelpers';

/* ======================================================
   GENERIC CATALOG CRUD HANDLERS
====================================================== */

/**
 * GENERIC CREATE — data access via the catalog repository port (P1-8).
 */
export async function handleCatalogCreate(
    req: Request,
    res: Response,
    repository: CatalogAdminRepository,
    schema: z.ZodTypeAny,
    options: {
        auditAction?: string;
        slugifyName?: boolean;
        preOp?: (payload: Record<string, unknown>) => Promise<Record<string, unknown>>;
        postOp?: (item: CatalogAdminEntity) => void | Promise<void>;
    } = {}
) {
    try {
        if (!hasAdminAccess(req)) {
            return sendContractErrorResponse(req, res, 403, 'Admin access required');
        }

        let payload: Record<string, unknown> = req.body as Record<string, unknown>;
        if (options.preOp) {
            payload = await options.preOp(payload);
        }

        const parsed = schema.safeParse(payload);
        if (!parsed.success) {
            return sendValidationError(req, res, parsed.error);
        }

        const data = parsed.data as Record<string, unknown>;
        if (options.slugifyName && data.name) {
            data.slug = slugify(data.name as string, { lower: true, strict: true }) + '-' + nanoid(6);
        }

        const item = await repository.create(data);

        if (options.postOp) void options.postOp(item);

        if (options.auditAction) {
            void logAdminAction({ req, action: options.auditAction, targetType: repository.entityName as LogAdminActionParams['targetType'], targetId: getEntityId(item), metadata: { data }});
        }

        return sendCatalogResource(res, repository.entityName, item, `${repository.entityName} created successfully`);
    } catch (error) {
        if (isDuplicateKeyError(error)) {
            return sendContractErrorResponse(req, res, 400, `${repository.entityName} already exists`);
        }
        return sendCatalogError(req, res, error);
    }
}

/**
 * GENERIC UPDATE — data access via the catalog repository port (P1-8).
 */
export async function handleCatalogUpdate(
    req: Request,
    res: Response,
    repository: CatalogAdminRepository,
    schema: z.ZodTypeAny,
    options: {
        auditAction?: string;
        slugifyName?: boolean;
        preUpdate?: (id: string, payload: Record<string, unknown>, existing: CatalogAdminEntity) => Promise<Record<string, unknown>>;
        updateOp?: (id: string, data: Record<string, unknown>, existing: CatalogAdminEntity) => Promise<CatalogAdminEntity | unknown>;
        postOp?: (item: CatalogAdminEntity) => void | Promise<void>;
    } = {}
) {
    try {
        if (!hasAdminAccess(req)) {
            return sendContractErrorResponse(req, res, 403, 'Admin access required');
        }

        const id = getObjectIdParam(req, res);
        if (!id) return;
        const existing = await repository.findById(id);
        if (!existing) {
            return sendContractErrorResponse(req, res, 404, `${repository.entityName} not found`);
        }

        let payload: Record<string, unknown> = req.body as Record<string, unknown>;
        if (options.preUpdate) {
            payload = await options.preUpdate(id, payload, existing);
        }

        const parsed = schema.safeParse(payload);
        if (!parsed.success) {
            return sendValidationError(req, res, parsed.error);
        }

        const data = parsed.data as Record<string, unknown>;
        if (options.slugifyName && data.name) {
            data.slug = slugify(data.name as string, { lower: true, strict: true });
        }

        const item = options.updateOp
            ? await options.updateOp(id, data, existing)
            : await repository.update(id, data);

        if (options.postOp) void options.postOp(item as CatalogAdminEntity);

        if (options.auditAction) {
            const auditItem = item as CatalogAdminEntity | null;
            void logAdminAction({ req, action: options.auditAction, targetType: repository.entityName as LogAdminActionParams['targetType'], targetId: getEntityId(auditItem), metadata: { updates: data }});
        }

        return sendCatalogResource(res, repository.entityName, item, `${repository.entityName} updated successfully`);
    } catch (error) {
        if (isDuplicateKeyError(error)) {
            return sendContractErrorResponse(req, res, 400, `${repository.entityName} already exists`);
        }
        return sendCatalogError(req, res, error);
    }
}
