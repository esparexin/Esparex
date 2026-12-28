import { Request, Response } from 'express';
import { savedAdMutationSchema } from '@esparex/contracts';
import { respond } from "../../utils/respond";
import { sendErrorResponse } from "../../utils/errorResponse";
import { SavedAdRequest, getUserId } from './shared';
import { saveAd as saveAdService, unsaveAd as unsaveAdService } from '@esparex/core';
import { validateObjectIdOrThrow } from '@esparex/core';

export const saveAd = async (req: Request, res: Response) => {
    try {
        const savedAdReq = req as SavedAdRequest;
        const userId = getUserId(savedAdReq);
        if (!userId) return sendErrorResponse(req, res, 401, 'Unauthorized');
        const { adId } = req.body as { adId?: string };

        const finalAdId = (adId || savedAdReq.params.adId) as string;

        if (!finalAdId) {
            return sendErrorResponse(req, res, 400, 'Ad ID is required');
        }

        let safeAdId: string;
        try {
            safeAdId = validateObjectIdOrThrow('adId', finalAdId);
        } catch {
            return sendErrorResponse(req, res, 400, 'Invalid Ad ID format');
        }

        const result = await saveAdService(userId, safeAdId);

        if (!result) {
            return sendErrorResponse(req, res, 404, 'Ad not found');
        }

        res.status(201).json(respond({ success: true, message: 'Ad saved successfully' }, savedAdMutationSchema));
    } catch (error: unknown) {
        const duplicateKey = typeof error === 'object'
            && error !== null
            && error !== undefined
            && 'code' in error
            && (error as { code?: unknown }).code === 11000;
        if (duplicateKey) {
            return sendErrorResponse(req, res, 400, 'Ad already saved');
        }
        sendErrorResponse(req, res, 500, 'Failed to save ad');
    }
};

export const unsaveAd = async (req: Request, res: Response) => {
    try {
        const savedAdReq = req as SavedAdRequest;
        const userId = getUserId(savedAdReq);
        if (!userId) return sendErrorResponse(req, res, 401, 'Unauthorized');
        const adId = savedAdReq.params.adId as string;

        let safeAdId: string;
        try {
            safeAdId = validateObjectIdOrThrow('adId', adId);
        } catch {
            return sendErrorResponse(req, res, 400, 'Invalid Ad ID format');
        }

        await unsaveAdService(userId, safeAdId);
        res.json(respond({ success: true, message: 'Ad removed from saved' }, savedAdMutationSchema));
    } catch {
        sendErrorResponse(req, res, 500, 'Failed to unsave ad');
    }
};
