import { Request, Response } from 'express';
import { respond } from "../../utils/respond";
import { sendErrorResponse } from "../../utils/errorResponse";
import { SavedAdRequest, getUserId } from './shared';
import { getSavedAds as getSavedAdsService, logger } from '@esparex/core';
import { SAVED_ADS_MAX_LIMIT, SAVED_ADS_MAX_PAGE, savedAdsResponseSchema } from '@esparex/contracts';

export const getSavedAds = async (req: Request, res: Response) => {
    try {
        const savedAdReq = req as SavedAdRequest;
        const userId = getUserId(savedAdReq);
        if (!userId) return sendErrorResponse(req, res, 401, 'Unauthorized');

        const page = Math.min(SAVED_ADS_MAX_PAGE, Math.max(1, Number(req.query.page) || 1));
        const limit = Math.min(SAVED_ADS_MAX_LIMIT, Math.max(1, Number(req.query.limit) || 20));

        const { data, total } = await getSavedAdsService(userId, page, limit);
        // Unavailable listings can leave holes in a page of saved references.

        res.json(respond({
            success: true,
            data,
            pagination: {
                page,
                limit,
                total,
                hasMore: page * limit < total,
            },
        }, savedAdsResponseSchema));
    } catch (error) {
        logger.error('[getSavedAds] Failed', {
            error: error instanceof Error ? error.message : String(error)
        });
        sendErrorResponse(req, res, 500, 'Failed to fetch saved ads');
    }
};
