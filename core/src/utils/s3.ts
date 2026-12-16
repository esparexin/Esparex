import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import logger from './logger';
import { type PresignedUploadResult } from '@esparex/contracts';
import { getBucketName, s3Client, getS3BaseUrl } from './storageConfig';
import { isValidS3PublicImageUrl } from './imageUrlPolicy';

export { s3Client, getBucketName, getStagePhotoDir, getMissingS3UploadConfigKeys, isS3UploadConfigured } from './storageConfig';
export { isValidS3PublicImageUrl, isValidPersistedImageUrl, isPlaceholderImageUrl } from './imageUrlPolicy';
export { sanitizePersistedImageUrls, sanitizeStoredImageUrls } from './imageSanitizer';
export { getSignedFileUrl, extractS3KeyFromUrl, deleteFromS3ByKey, deleteFromS3Url } from './storedObjectAccess';
const ALLOWED_S3_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
    'video/mp4',
    'application/pdf',
]);

const normalizeMimeType = (contentType: string): string =>
    contentType.split(';')[0]?.trim().toLowerCase() || '';

// ─────────────────────────────────────────────────────────────────────────────
// CORE UTILITIES
// ─────────────────────────────────────────────────────────────────────────────
export async function uploadToS3(
    fileBuffer: Buffer,
    fileName: string,
    contentType: string = 'image/jpeg'
): Promise<string> {
    const activeBucket = getBucketName();

    if (!activeBucket) {
        throw new Error('S3_BUCKET_NAME environment variable is not defined');
    }

    const normalizedContentType = normalizeMimeType(contentType);
    if (!ALLOWED_S3_MIME_TYPES.has(normalizedContentType)) {
        throw new Error(`Unsupported file type for S3 upload: ${normalizedContentType || 'unknown'}`);
    }

    const command = new PutObjectCommand({
        Bucket: activeBucket,
        Key: fileName,
        Body: fileBuffer,
        ContentType: normalizedContentType,
        // No ACL header — public read is granted via bucket policy, not per-object ACL.
        // Using ACL: 'public-read' conflicts with AWS Block Public Access defaults on
        // buckets created after April 2023 and causes silent 403s.
        CacheControl: 'max-age=31536000, public', // Long cache for immutable uploads
    });

    try {
        await s3Client.send(command);
        const url = `${getS3BaseUrl(activeBucket).replace(/\/$/, '')}/${fileName}`;

        if (!isValidS3PublicImageUrl(url)) {
            throw new Error(`Generated S3 URL does not match expected public domain pattern: ${url}`);
        }
        return url;
    } catch (error) {
        logger.error('Error uploading to S3:', error);
        throw new Error(`Failed to upload to S3: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

export type { PresignedUploadResult };

/**
 * Generate a pre-signed S3 PUT URL so the browser can upload directly to S3
 * without routing file bytes through the Node.js server.
 *
 * @param key         - Full S3 object key (e.g. "ads/2024/abc123.webp")
 * @param contentType - MIME type of the file to be uploaded
 * @param expiresIn   - Seconds until the URL expires (default: 300 s / 5 min)
 */
export async function generatePresignedUploadUrl(
    key: string,
    contentType: string,
    expiresIn = 300
): Promise<PresignedUploadResult> {
    const bucket = getBucketName();
    if (!bucket) throw new Error('S3_BUCKET_NAME environment variable is not defined');

    const normalizedContentType = normalizeMimeType(contentType);
    if (!ALLOWED_S3_MIME_TYPES.has(normalizedContentType)) {
        throw new Error(`Unsupported file type for presigned upload: ${normalizedContentType || 'unknown'}`);
    }

    const command = new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        ContentType: normalizedContentType,
        // No ACL header — public read granted via bucket policy (see AWS Console).
        CacheControl: 'max-age=31536000, public',
    });

    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn });
    const publicUrl = `${getS3BaseUrl(bucket).replace(/\/$/, '')}/${key}`;

    logger.info('Generated presigned upload URL', { key, expiresIn });

    return { uploadUrl, publicUrl, key };
}
