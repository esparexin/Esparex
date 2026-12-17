import { getBucketName, uploadToS3 } from './s3';
import { access, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { isStagePhotoName, STAGE_PHOTO_PREFIX } from '@esparex/shared';
import { AppError } from '../shared-kernel/errors/AppError';
import { getStagePhotoDir } from './storageConfig';
import crypto from 'crypto';
import logger from './logger';
import { env } from '../config/env';
import { imageDomainRegistry } from "@esparex/contracts";
import { optimizeWithSharp } from './imageOptimization';

let hasWarnedMissingS3InTest = false;

const warnMissingS3BucketOncePerTestRun = (folder: string) => {
    const message = `⚠️ S3_BUCKET_NAME missing. Using placeholder images for '${folder}' to prevent DB BSON crash.`;

    if (env.NODE_ENV === 'test') {
        if (hasWarnedMissingS3InTest) {
            return;
        }
        hasWarnedMissingS3InTest = true;
        logger.warn(message);
        return;
    }

    logger.warn(message);
};

/**
 * Robustly processes an image (URL, Base64, or Buffer).
 * - If string is URL, returns it as is.
 * - If string is Base64 or Buffer:
 *    - Optimizes with Sharp (resize + WebP).
 *    - Uploads to S3.
 */
export const processSingleImage = async (
    image: string | Buffer,
    folder: string,
    inputMimeType: string = 'image/jpeg'
): Promise<{ url: string; thumbnailUrl: string; hash: string }> => {
    // SECURITY: Prevent MongoDB BSON Size Limit (16MB) Crash
    const stageDir = getStagePhotoDir();
    if (!stageDir && !getBucketName()) {
        warnMissingS3BucketOncePerTestRun(folder);
        return {
            url: imageDomainRegistry.placeholderImageUrl,
            thumbnailUrl: imageDomainRegistry.placeholderImageUrl,
            hash: `dev-hash`
        };
    }

    try {
        if (!image) return { url: "", thumbnailUrl: "", hash: "" };

        let buffer: Buffer;
        let mimeType = inputMimeType;
        if (stageDir && typeof image === 'string' && image.startsWith(STAGE_PHOTO_PREFIX)) {
            const name = image.slice(STAGE_PHOTO_PREFIX.length);
            if (!isStagePhotoName(name) || name.startsWith('thumb-')) throw new AppError('Invalid photo reference', 400);
            await Promise.all([access(join(stageDir, name)), access(join(stageDir, 'thumb-' + name))]);
            return { url: image, thumbnailUrl: STAGE_PHOTO_PREFIX + 'thumb-' + name, hash: 'existing-url' };
        }
        if (Buffer.isBuffer(image)) {
            buffer = image;
        } else if (image.startsWith('http')) {
            return { url: image, thumbnailUrl: image, hash: "existing-url" };
        } else {
            const match = image.match(new RegExp('^data:([A-Za-z-+/]+);base64,(.+)$'));
            if (match && match.length === 3) {
                mimeType = match[1] ?? 'image/jpeg';
                buffer = Buffer.from(match[2] ?? '', 'base64');
            } else {
                try {
                    buffer = Buffer.from(image.replace(/^data:image\/\w+;base64,/, ""), 'base64');
                } catch (e) {
                    logger.error("Invalid base64 string", e);
                    return {
                        url: "https://placehold.co/600x400/png?text=Invalid+Image",
                        thumbnailUrl: "https://placehold.co/600x400/png?text=Invalid+Image",
                        hash: "invalid"
                    };
                }
            }
        }

        // Generate content hash BEFORE optimization to ensure raw content uniqueness
        const hash = crypto.createHash('sha256').update(buffer).digest('hex');

        const optimized = await optimizeWithSharp(buffer, mimeType);
        const finalBuffer = optimized.buffer;
        const finalMimeType = optimized.mimeType;
        const finalExtension = optimized.extension;

        if (stageDir) {
            // Sharp falls back to the original buffer for unsupported or invalid uploads.
            if (finalMimeType !== 'image/webp' || finalBuffer === buffer) {
                throw new AppError('Please upload a valid image.', 400);
            }
            const name = crypto.randomUUID() + '.webp';
            const options = { flag: 'wx', mode: 0o600 };
            await writeFile(join(stageDir, name), finalBuffer, options);
            try {
                await writeFile(join(stageDir, 'thumb-' + name), optimized.thumbnailBuffer, options);
            } catch (error) {
                await unlink(join(stageDir, name));
                throw error;
            }
            return { url: STAGE_PHOTO_PREFIX + name, thumbnailUrl: STAGE_PHOTO_PREFIX + 'thumb-' + name, hash };
        }

        // Ensure folder doesn't have trailing slash before appending
        const basePath = folder.endsWith('/') ? folder.slice(0, -1) : folder;
        const fileName = `${basePath}/${Date.now()}-${crypto.randomUUID()}.${finalExtension}`;
        const thumbFileName = `${basePath}/thumb-${Date.now()}-${crypto.randomUUID()}.${finalExtension}`;

        const url = await uploadToS3(finalBuffer, fileName, finalMimeType);
        const thumbnailUrl = await uploadToS3(optimized.thumbnailBuffer, thumbFileName, finalMimeType);

        return { url, thumbnailUrl, hash };
    } catch (error) {
        if (stageDir && error instanceof AppError) throw error;
        if (stageDir) throw new Error('Stage photo processing failed');
        logger.error("Image Processing Error:", error);
        return {
            url: imageDomainRegistry.placeholderImageUrl,
            thumbnailUrl: imageDomainRegistry.placeholderImageUrl,
            hash: "error"
        };
    }
};

/**
 * Process multiple images
 */
export const processImages = async (
    images: (string | Buffer)[],
    folder: string
): Promise<{ url: string; thumbnailUrl: string; hash: string }[]> => {
    try {
        return await Promise.all(images.map(img => processSingleImage(img, folder)));
    } catch (error) {
        if (getStagePhotoDir()) throw error;
        logger.error("Multiple Image Processing Error:", error);
        return images.map(() => ({
            url: `https://placehold.co/600x400/png?text=Upload+Failed`,
            thumbnailUrl: `https://placehold.co/600x400/png?text=Upload+Failed`,
            hash: "error"
        }));
    }
};
