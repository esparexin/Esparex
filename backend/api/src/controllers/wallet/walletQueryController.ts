/**
 * ESPAREX — CANONICAL WALLET QUERY CONTROLLER (SSOT)
 *
 * Single Source of Truth for user-facing wallet read operations.
 * Extracted from:
 *   - backend/src/controllers/wallet/walletQueryController.ts
 *   - backend/admin/src/controllers/wallet/walletQueryController.ts
 *
 * Both workspace files now re-export from here.
 */
import { postingBalanceSchema } from '@esparex/contracts';
import { AppError, logger } from '@esparex/core';
import { TraceContext } from '@esparex/shared';
import { Request, Response } from 'express';
import { respond } from '../../utils/respond';
import { sendErrorResponse } from '../../utils/errorResponse';
import {
    getPostingBalanceByUserId,
    getTransactionHistoryByUserId,
    getWalletSummaryByUserId,
} from '@esparex/core/domains/payments';

function walletFailure(req: Request, res: Response, error: unknown) {
    logger.error('Wallet query failed', {
        requestId: TraceContext.getCorrelationId(),
        operation: req.route?.path,
        errorType: error instanceof Error ? error.name : 'Unknown',
    });
    if (error instanceof AppError && error.statusCode === 503) {
        return sendErrorResponse(req, res, 503, 'Wallet availability cannot be confirmed');
    }
    return sendErrorResponse(req, res, 500, 'Failed to load wallet data');
}

/**
 * @deprecated Legacy parallel endpoint. Prefer /api/plans-wallet/v1 (PlansWalletV1Controller) or /api/payments/credits/wallet (creditController.getCreditWalletSummary).
 */
export const getWalletSummary = async (req: Request, res: Response) => {
    try {
        const userId = req.user?._id;
        if (!userId) return sendErrorResponse(req, res, 401, 'Unauthorized');

        const wallet = await getWalletSummaryByUserId(userId.toString());

        res.json(respond({ success: true, data: wallet }));
    } catch (error: unknown) {
        return walletFailure(req, res, error);
    }
};

/**
 * @deprecated Legacy transaction list endpoint. Prefer /api/plans-wallet/v1 (PlansWalletV1Controller) or /api/payments/credits/ledger (creditController.getCreditLedgerHistory).
 */
export const getTransactionHistory = async (req: Request, res: Response) => {
    try {
        const userId = req.user?._id;
        if (!userId) return sendErrorResponse(req, res, 401, 'Unauthorized');

        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
        const skip = Math.min(10000, Math.max(0, Number(req.query.skip) || 0));
        const history = await getTransactionHistoryByUserId(userId.toString(), { limit, skip });

        const page = Math.floor(skip / limit) + 1;
        const totalPages = Math.ceil(history.pagination.total / limit);
        const hasMore = skip + history.transactions.length < history.pagination.total;

        res.json(respond({
            success: true,
            data: {
                transactions: history.transactions,
                pagination: {
                    ...history.pagination,
                    page,
                    totalPages,
                    hasMore
                }
            }
        }));
    } catch (error: unknown) {
        return walletFailure(req, res, error);
    }
};

export const getPostingBalance = async (req: Request, res: Response) => {
    try {
        const userId = req.user?._id?.toString();
        if (!userId) return sendErrorResponse(req, res, 401, 'Unauthorized');

        const balance = await getPostingBalanceByUserId(userId);
        res.json(respond({ success: true, data: postingBalanceSchema.parse(balance) }));
    } catch (error: unknown) {
        return walletFailure(req, res, error);
    }
};
