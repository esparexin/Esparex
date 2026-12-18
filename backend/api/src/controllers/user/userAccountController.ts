import { logger } from '@esparex/core';
import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { checkUserExistsById, blockUserById, unblockUserById } from '@esparex/core/domains/identity';
import { softDeleteBusinessesByUserId } from '@esparex/core';
import { sendSuccessResponse } from "../../utils/respond";
import { updateUserStatus } from '@esparex/core/domains/identity';
import { sendErrorResponse } from "../../utils/errorResponse";
import { getAuthCookieOptions, getLegacyHostOnlyAuthCookieOptions } from '@esparex/core';
import { getStorageSafeId } from './shared';

const resolveBlockerEntities = (req: Request, res: Response) => {
    if (!req.user) {
        sendErrorResponse(req, res, 401, 'Unauthorized');
        return null;
    }

    const blockerId = getStorageSafeId(req.user);
    if (!blockerId) {
        sendErrorResponse(req, res, 401, 'Invalid session');
        return null;
    }

    const blockedUserId = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(blockedUserId)) {
        sendErrorResponse(req, res, 400, 'Invalid user id');
        return null;
    }

    if (blockedUserId === blockerId) {
        sendErrorResponse(req, res, 400, 'You cannot block yourself');
        return null;
    }

    return { blockerId, blockedUserId };
};

export const deleteMe = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      sendErrorResponse(req, res, 401, 'Unauthorized');
      return;
    }

    const userId = getStorageSafeId(req.user);

    if (!userId) {
      sendErrorResponse(req, res, 401, 'Invalid session');
      return;
    }

    const deleteBody = req.body as Record<string, unknown>;
    const reason = typeof deleteBody.reason === 'string' ? deleteBody.reason.trim() : '';
    const feedback = typeof deleteBody.feedback === 'string' ? deleteBody.feedback.trim() : '';
    const combinedReason = [reason, feedback].filter(Boolean).join(': ') || undefined;

    await updateUserStatus(userId, 'deleted', {
      actor: 'USER',
      reason: combinedReason,
    });

    // Business soft-delete cascade (Ads + SmartAlerts already handled by UserStatusService)
    await softDeleteBusinessesByUserId(userId);

    res.clearCookie('esparex_auth', getLegacyHostOnlyAuthCookieOptions(0));
    res.clearCookie('esparex_auth', getAuthCookieOptions(0));

    res.status(204).end();
    return;
  } catch (err) {
    next(err);
  }
};

export const blockUser = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const entities = resolveBlockerEntities(req, res);
    if (!entities) return;
    const { blockerId, blockedUserId } = entities;

    const blockedUserExists = await checkUserExistsById(blockedUserId);
    if (!blockedUserExists) {
      sendErrorResponse(req, res, 404, 'User not found');
      return;
    }

    await blockUserById(blockerId, blockedUserId);

    logger.info('[BlockGuard] User blocked', {
      blockerId,
      blockedUserId
    });

    sendSuccessResponse(res, { blockedUserId }, 'User blocked successfully');
    return;
  } catch (err) {
    next(err);
  }
};

export const unblockUser = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const entities = resolveBlockerEntities(req, res);
    if (!entities) return;
    const { blockerId, blockedUserId } = entities;

    await unblockUserById(blockerId, blockedUserId);

    logger.info('[BlockGuard] User unblocked', {
      blockerId,
      blockedUserId
    });

    sendSuccessResponse(res, { blockedUserId }, 'User unblocked successfully');
    return;
  } catch (err) {
    next(err);
  }
};
