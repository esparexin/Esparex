import crypto from "crypto";
import sharp from "sharp";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { s3Client, extractS3KeyFromUrl, uploadToS3, deleteFromS3ByKey } from "../utils/s3";
import logger from "../utils/logger";
import { ImageOptimizationJobPayload } from "../queues/imageQueue";
import { applyListingWatermark } from '../utils/watermark';

export async function optimizeImages(data: ImageOptimizationJobPayload, folder: string, hasListing: boolean, activeBucket: string) {
    const { imageUrls, entityId, entityType } = data;
    const replacementMap = new Map<string, { hdUrl: string; thumbUrl: string }>();
    const computedHashes: string[] = [];
    let moderationFlagged = false;
    let moderationReason: string | undefined;
    let imagesProcessedCount = 0;
    let imagesSkippedCount = 0;
    let thumbsGeneratedCount = 0;
    const startProcessingTime = Date.now();

    for (const rawUrl of imageUrls) {
        const rawKey = extractS3KeyFromUrl(rawUrl);
        if (!rawKey) {
            imagesSkippedCount++;
            continue;
        }

        // S3-First Recovery Check
        const fileBaseName = rawKey.split('/').pop()?.replace(/\.[^/.]+$/, "") || crypto.randomUUID();
        const basePath = `${folder}/${entityId}`;
        const hdKey = `${basePath}/${fileBaseName}-hd.webp`;
        const thumbKey = `${basePath}/${fileBaseName}-thumb.webp`;

        let hdUrl: string | undefined;
        let thumbUrl: string | undefined;

        try {
            const { HeadObjectCommand } = await import('@aws-sdk/client-s3');
            await s3Client.send(new HeadObjectCommand({ Bucket: activeBucket, Key: hdKey }));

            const cloudfrontUrl = process.env.AWS_CLOUDFRONT_URL;
            const baseUrl = cloudfrontUrl
                ? cloudfrontUrl.trim().replace(/\/$/, '')
                : `https://${activeBucket}.s3.${process.env.AWS_REGION || 'ap-south-1'}.amazonaws.com`;
            hdUrl = `${baseUrl}/${hdKey}`;
            thumbUrl = `${baseUrl}/${thumbKey}`;
            logger.info(`[ImageWorker] Target S3 key already exists (idempotency hit): ${hdKey}`);
        } catch {
            // File not found on S3, needs optimization
        }

        if (hdUrl && thumbUrl) {
            replacementMap.set(rawUrl, { hdUrl, thumbUrl });
            imagesSkippedCount++;
            continue;
        }

        try {
            const getCommand = new GetObjectCommand({
                Bucket: activeBucket,
                Key: rawKey
            });
            const response = await s3Client.send(getCommand);
            const stream = response.Body as NodeJS.ReadableStream;

            if (!stream) {
                logger.warn(`[ImageWorker] Read stream failed for ${rawKey}`);
                imagesSkippedCount++;
                continue;
            }

            const chunks: Buffer[] = [];
            for await (const chunk of stream) {
                chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
            }
            const rawBuffer = Buffer.concat(chunks);

            // 🔍 Moderate image buffer (Perceptual dHash + OCR contact detection)
            try {
                const { DuplicateImageService } = await import('../domains/moderation/classifiers/DuplicateImageService');
                const dupService = new DuplicateImageService();
                const fp = await dupService.computeFingerprint(rawBuffer);
                if (fp?.hash) computedHashes.push(fp.hash);

                const { LocalOcrProvider } = await import('../domains/moderation/classifiers/LocalOcrProvider');
                const ocrProvider = new LocalOcrProvider();
                const ocrResult = await ocrProvider.process(rawBuffer);
                if (!ocrResult.passed && hasListing) {
                    moderationFlagged = true;
                    moderationReason = ocrResult.reason || 'Prohibited off-platform contact details detected in image';
                    logger.warn('[ImageWorker] Image flagged by OCR watermark inspection', { entityId, reason: moderationReason });
                }
            } catch (modErr) {
                logger.warn('[ImageWorker] Non-blocking moderation inspection exception', modErr);
            }

            const hdBuffer = await sharp(rawBuffer, { failOn: 'none' })
                .rotate()
                .resize({ width: 1080, withoutEnlargement: true })
                .webp({ quality: 80, effort: 4 })
                .toBuffer();

            const finalHdBuffer = (entityType === 'ad' && hasListing)
                ? await applyListingWatermark(hdBuffer)
                : hdBuffer;

            const uploadedHdUrl = await uploadToS3(finalHdBuffer, hdKey, "image/webp");

            const thumbBuffer = await sharp(rawBuffer, { failOn: 'none' })
                .rotate()
                .resize({ width: 400, withoutEnlargement: true })
                .webp({ quality: 70, effort: 4 })
                .toBuffer();

            const uploadedThumbUrl = await uploadToS3(thumbBuffer, thumbKey, "image/webp");

            replacementMap.set(rawUrl, { hdUrl: uploadedHdUrl, thumbUrl: uploadedThumbUrl });

            // Delete original staging file
            if (rawKey.includes('business-staging') || rawKey.includes('temp/')) {
                await deleteFromS3ByKey(rawKey).catch(e => {
                    logger.warn(`[ImageWorker] Failed to delete original staging object: ${rawKey}`, e);
                });
            }

            imagesProcessedCount++;
            thumbsGeneratedCount++;
            logger.info(`[ImageWorker] Optimized successfully: ${rawKey} -> ${uploadedHdUrl}`);
        } catch (error) {
            logger.error(`[ImageWorker] Failed to optimize image ${rawUrl}:`, error);
            // Retryable failure (timeout, network drop)
            throw error;
        }
    }
    return { replacementMap, computedHashes, moderationFlagged, moderationReason, imagesProcessedCount, imagesSkippedCount, thumbsGeneratedCount, startProcessingTime };
}
