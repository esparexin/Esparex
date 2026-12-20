import type { Request, Response } from 'express';
import { escapeRegExp } from '@esparex/core';
import { CatalogRequestService } from '@esparex/core';
import { sendPaginatedResponse, sendSuccessResponse } from '../utils/respond';
import { AppError } from '@esparex/core';
import { sendControllerError, getParamId } from './catalogRequestContext';

export const getAdminCatalogRequests = async (req: Request, res: Response) => {
    try {
        const query = req.query as {
            status?: 'all' | 'pending' | 'approved' | 'rejected' | 'duplicate' | 'resolved';
            requestType?: 'brand' | 'model';
            q?: string;
            page?: number;
            limit?: number;
        };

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

        return sendPaginatedResponse(res, { items, total, page, limit });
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

        return sendSuccessResponse(res, request);
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};

export const getAdminCatalogRequestStats = async (req: Request, res: Response) => {
    try {
        const query = req.query as { requestType?: 'brand' | 'model' };
        const match: Record<string, unknown> = {};

        if (query.requestType) {
            match.requestType = query.requestType;
        }

        const { groupedCounts, totalCount } = await CatalogRequestService.getCatalogRequestStats(match);

        const emptyBuckets = {
            pending: 0,
            approved: 0,
            rejected: 0,
            duplicate: 0,
            resolved: 0,
            total: 0,
        };

        const stats = {
            total: totalCount,
            byStatus: { ...emptyBuckets },
            byRequestType: {
                brand: { ...emptyBuckets },
                model: { ...emptyBuckets },
            },
        };

        type StatusKey = 'pending' | 'approved' | 'rejected' | 'duplicate' | 'resolved';
        type RequestTypeKey = 'brand' | 'model';

        groupedCounts.forEach((row: { _id: { requestType: RequestTypeKey, status: StatusKey }, count: number }) => {
            const requestType = row._id.requestType;
            const status = row._id.status;

            stats.byStatus[status] += row.count;
            stats.byStatus.total += row.count;
            stats.byRequestType[requestType][status] += row.count;
            stats.byRequestType[requestType].total += row.count;
        });

        return sendSuccessResponse(res, stats);
    } catch (error) {
        return sendControllerError(req, res, error);
    }
};
