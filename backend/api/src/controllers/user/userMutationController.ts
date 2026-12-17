import { logger } from '@esparex/core';
import { env } from '@esparex/core';
import { Request, Response, NextFunction } from 'express';
import type { IUser } from '@esparex/core';
import * as userService from '@esparex/core/domains/identity';
import { getUserAvatarById } from '@esparex/core/domains/identity';
import { getBusinessByUserIdLean } from '@esparex/core';
import { deleteFromS3Url, getMissingS3UploadConfigKeys, isPlaceholderImageUrl, isS3UploadConfigured } from '@esparex/core';
import { processSingleImage } from '@esparex/core';
import { sendSuccessResponse } from "../../utils/respond";
import { normalizeLocation } from '@esparex/core';
import { sendErrorResponse } from "../../utils/errorResponse";
import fs from 'fs/promises';
import { getBusinessStatus, getStorageSafeId, getUploadedFile, sanitizeUser, toSharedUser } from './shared';
import { validateUploadPath } from './userUploadController';

export { uploadFile } from './userUploadController';
export { deleteMe, blockUser, unblockUser } from './userAccountController';
export const updateMe = async (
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

    const currentUser = await getUserAvatarById(userId);
    const oldAvatarUrl = typeof currentUser?.avatar === 'string' ? currentUser.avatar : null;
    let oldAvatarDeleted = false;

    const updates: Partial<IUser> = { ...(req.body as Partial<IUser>) };

    const updateRecord = updates as Record<string, unknown>;
    delete updateRecord.role;
    delete updateRecord.password;
    delete updateRecord.salt;
    delete updateRecord.mobile;
    delete updateRecord.isVerified;
    delete updateRecord.isEmailVerified;
    delete updateRecord.isPhoneVerified;
    delete updateRecord.trustScore;
    delete updateRecord.status;
    delete updateRecord.wallet;

    if (typeof updates.email === 'string') {
      const trimmed = updates.email.trim().toLowerCase();
      if (trimmed) {
        updates.email = trimmed;
      } else {
        delete updateRecord.email;
      }
    } else if (updates.email === null || updates.email === undefined) {
      delete updateRecord.email;
    }

    if (req.body.removePhoto === 'true' || req.body.profilePhoto === '') {
      updates.avatar = '';
    }

    const file = getUploadedFile(req);
    if (file) {
      if (!isS3UploadConfigured()) {
        logger.error('[Avatar Upload] Missing S3 upload configuration', {
          missingConfig: getMissingS3UploadConfigKeys(),
        });
        if (env.NODE_ENV !== 'development') {
            sendErrorResponse(req, res, 503, 'Image upload service is not configured on this environment.');
            return;
        }
      }

      try {
        const safeFilePath = validateUploadPath(file.path);
        const diskBuffer = await fs.readFile(safeFilePath);
        const { url: s3Url } = await processSingleImage(
          diskBuffer,
          `users/${userId}/avatar`,
          file.mimetype
        );

        if (file.path) {
          const safeUnlinkPath = validateUploadPath(file.path);
          await fs.unlink(safeUnlinkPath).catch(err => logger.error("Disk cleanup error", err));
        }

        if (!s3Url || isPlaceholderImageUrl(s3Url)) {
          if (env.NODE_ENV !== 'development') {
              sendErrorResponse(req, res, 502, 'Profile photo upload failed. Please retry.');
              return;
          }
        }

        if (oldAvatarUrl && oldAvatarUrl !== s3Url) {
          try {
            oldAvatarDeleted = await deleteFromS3Url(oldAvatarUrl);
          } catch (cleanupError) {
            logger.warn(`[Avatar Cleanup] Failed to delete old avatar for user ${userId}`, cleanupError);
          }
        }

        updates.avatar = s3Url;
      } catch (err) {
        next(err);
        return;
      }
    }

    if (updates.avatar && typeof updates.avatar === 'string' && updates.avatar.startsWith('data:image')) {
      logger.warn(`[Blocked] Base64 upload attempt: ${userId}`);
      delete updates.avatar;
    }

    const bodyProfilePhoto = (req.body as Record<string, unknown>).profilePhoto;
    if (bodyProfilePhoto && typeof bodyProfilePhoto === 'string' && !updates.avatar) {
      if (bodyProfilePhoto.startsWith('data:image')) {
        logger.warn(`[Blocked] Base64 upload attempt: ${userId}`);
      } else {
        updates.avatar = bodyProfilePhoto;
      }
      delete (updates as Record<string, unknown>).profilePhoto;
    }

    if (
      updates.avatar &&
      typeof updates.avatar === 'string' &&
      oldAvatarUrl &&
      oldAvatarUrl !== updates.avatar &&
      !oldAvatarDeleted
    ) {
      try {
        await deleteFromS3Url(oldAvatarUrl);
      } catch (cleanupError) {
        logger.warn(`[Avatar Cleanup] Failed to delete previous avatar for user ${userId}`, cleanupError);
      }
    }

    try {
      const locationData = await normalizeLocation(req.body);
      if (locationData) {
        updates.location = {
          city: locationData.city,
          state: locationData.state,
          coordinates: locationData.coordinates
        };

      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Invalid location';
      sendErrorResponse(req, res, 400, message);
      return;
    }

    const [updated, business] = await Promise.all([
      userService.updateUser(userId, updates),
      getBusinessByUserIdLean(userId)
    ]);

    if (!updated) {
      sendErrorResponse(req, res, 404, 'User not found');
      return;
    }

    const safeUpdated = sanitizeUser(updated);
    const businessStatus = getBusinessStatus(business?.status);
    const responseData = toSharedUser(
      safeUpdated,
      businessStatus,
      business?._id?.toString()
    );

    sendSuccessResponse(res, responseData, 'Profile updated successfully');
    return;
  } catch (err) {
    next(err);
  }
};
