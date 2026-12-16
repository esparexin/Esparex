import { STAGE_PHOTO_PREFIX } from '@esparex/shared';
import { logger } from '@esparex/core';
import { env } from '@esparex/core';
import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { getStagePhotoDir, getMissingS3UploadConfigKeys, isPlaceholderImageUrl, isS3UploadConfigured } from '@esparex/core';
import { processSingleImage } from '@esparex/core';
import { sendSuccessResponse } from "../../utils/respond";
import { sendErrorResponse } from "../../utils/errorResponse";
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { getStorageSafeId, getUploadedFile } from './shared';

// P4 note: validateUploadPath stays co-located until Phase 5 extracts avatar
// upload into IdentityService (moving it alone would breach the file-size
// ratchet on the receiving module for zero structural gain).
export function validateUploadPath(filePath: string): string {
    const tempDir = os.tmpdir();
    const resolvedPath = path.resolve(filePath);
    if (!resolvedPath.startsWith(path.resolve(tempDir)) || resolvedPath.includes('..')) {
        throw new Error('Security Error: Invalid upload file path expression');
    }
    return resolvedPath;
}

export const uploadFile = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const localPhotos = getStagePhotoDir();
    if (!localPhotos && !isS3UploadConfigured()) {
      logger.error('[Upload] Missing S3 upload configuration', {
        missingConfig: getMissingS3UploadConfigKeys(),
        url: req.originalUrl,
      });
      if (env.NODE_ENV !== 'development') {
          sendErrorResponse(req, res, 503, 'Image upload service is not configured on this environment.');
          return;
      }
    }

    if (!req.user) {
      sendErrorResponse(req, res, 401, 'Unauthorized');
      return;
    }

    const file = getUploadedFile(req);
    if (!file) {
      logger.warn('[Upload] File upload failed: No file found in request', {
        userId: getStorageSafeId(req.user),
        method: req.method,
        url: req.originalUrl,
        contentType: req.headers['content-type']
      });
      sendErrorResponse(req, res, 400, 'No file uploaded');
      return;
    }

    const userId = getStorageSafeId(req.user);
    const uploadBody = req.body as Record<string, unknown>;
    const requestedFolder = typeof uploadBody.folder === 'string' ? uploadBody.folder : '';
    const adId = typeof uploadBody.adId === 'string' ? uploadBody.adId.trim() : '';
    const businessId = typeof uploadBody.businessId === 'string' ? uploadBody.businessId.trim() : '';
    const serviceId = typeof uploadBody.serviceId === 'string' ? uploadBody.serviceId.trim() : '';
    const normalizedFolder = requestedFolder.trim().toLowerCase();
    const keyFolder = (() => {
      const isValidObjectId = (value: string): boolean => mongoose.Types.ObjectId.isValid(value);

      switch (normalizedFolder) {
        case '':
        case 'avatar':
        case 'avatars':
          return `users/${userId}/avatar`;
        case 'ad':
        case 'ads':
          if (!isValidObjectId(adId)) return null;
          return `ads/${adId}`;
        case 'business':
        case 'businesses':
          if (!isValidObjectId(businessId)) return null;
          return `businesses/${businessId}`;
        case 'service':
        case 'services':
          if (!isValidObjectId(serviceId)) return null;
          return `services/${serviceId}`;
        case 'document':
        case 'documents':
          return `users/${userId}/documents`;
        case 'business-staging':
        case 'staging':
          return `users/${userId}/business-staging`;
        default:
          return null;
      }
    })();
    if (!keyFolder) {
      sendErrorResponse(req, res, 400, 'Valid entity ID is required for requested upload folder');
      return;
    }
    const { url: s3Url, key, hash: imageHash } = await (async () => {
      const safeFilePath = validateUploadPath(file.path);
      const result = await fs.readFile(safeFilePath)
        .then(buffer => processSingleImage(buffer, keyFolder, file.mimetype))
        .finally(() => fs.unlink(safeFilePath).catch(err => logger.error("Disk cleanup error", err)));
      if (!result.url || isPlaceholderImageUrl(result.url)) {
        if (localPhotos || env.NODE_ENV !== 'development') {
            throw new Error('UPLOAD_PLACEHOLDER_RESULT');
        }
      }
      const fileName = localPhotos ? result.url.slice(STAGE_PHOTO_PREFIX.length) : result.url.split('/').pop();
      return { ...result, key: `${keyFolder}/${fileName}` };
    })();

    sendSuccessResponse(res, {
      url: s3Url,
      key: key,
      hash: imageHash,
      mimeType: file.mimetype,
      size: file.size
    });
    return;
  } catch (err) {
    if (err instanceof Error && err.message === 'UPLOAD_PLACEHOLDER_RESULT') {
      sendErrorResponse(req, res, 502, 'File upload failed. Please retry.');
      return;
    }
    next(err);
  }
};
