import type { Request, Response } from 'express';
import { AppError, CatalogRequestService, escapeRegExp } from '@esparex/core';
import { catalogRequestResponses, type CatalogRequestListFilters } from '@esparex/contracts';
import { sendPaginatedResponse, sendSuccessResponse } from '../utils/respond';
import { sendControllerError, getParamId } from './catalogRequestContext';

export const getAdminCatalogRequests = async (req: Request, res: Response) => {
    try {
        const query: CatalogRequestListFilters = req.query;

        const page = Math.min(1000, Math.max(1, Number(query.page ?? 1)));
        const limit = Math.min(50, Math.max(1, Number(query.limit ?? 20)));
        const skip = (page - 1) * limit;

        const filter: Record<string, unknown> = {};

        if (query.status && query.status !== 'all') {
            if (query.status === 'resolved') {
                filter.status = { $in: ['resolved', 'approved', 'rejected', 'merged'] };
            } else if (query.status === 'duplicate') {
                filter.status = { $in: ['duplicate', 'merged'] };
            } else {
                filter.status = query.status;
            }
        }

        if (query.requestType) {
            filter.requestType = query.requestType;
        }

        if (query.q) {
            const safeSearch = escapeRegExp(query.q);
            filter.$or = [
                { requestedName: { $regex: safeSearch, $options: 'i' } },
                { canonicalName: { $regex: safeSearch, $options: 'i' } },
                { normalizedName: { $regex: safeSearch, $options: 'i' } },
            ];
        }

        const { items, total } = await CatalogRequestService.getCatalogRequests(filter, skip, limit, true);

        return sendPaginatedResponse(res, { items, total, page, limit }, catalogRequestResponses.list);
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

export const getAdminCatalogRequestById = async (req: Request, res: Response) => {
    try {
        const request = await CatalogRequestService.getCatalogRequestById(getParamId(req), true);

        if (!request) {
            throw new AppError('Catalog request not found.', 404, 'CATALOG_REQUEST_NOT_FOUND');
        }

        return sendSuccessResponse(res, request, { schema: catalogRequestResponses.detail });
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

export const getAdminCatalogRequestStats = async (req: Request, res: Response) => {
    try {
        const query: CatalogRequestListFilters = req.query;
        const match: Record<string, unknown> = {};

        if (query.requestType) {
            match.requestType = query.requestType;
        }

        const stats = await CatalogRequestService.getCatalogRequestStats(match);
        return sendSuccessResponse(res, stats, { schema: catalogRequestResponses.stats });
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};
