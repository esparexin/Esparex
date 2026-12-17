import { GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import logger from './logger';
import { env } from '../config/env';
import { getBucketName, s3Client } from './storageConfig';

export async function getSignedFileUrl(key: string, expiresInSeconds: number = 3600): Promise<string> {
    const activeBucket = getBucketName();
    if (!activeBucket) return "";

    const command = new GetObjectCommand({
        Bucket: activeBucket,
        Key: key
    });

    try {
        return await getSignedUrl(s3Client, command, { expiresIn: expiresInSeconds });
    } catch (error) {
        logger.error("Error generating signed URL:", error);
        return "";
    }
}

export function extractS3KeyFromUrl(url: string): string | null {
    if (!url || typeof url !== 'string') return null;

    const activeBucket = getBucketName();
    if (!activeBucket) return null;

    try {
        const parsed = new URL(url);
        const host = parsed.hostname.toLowerCase();
        const normalizedPath = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');
        if (!normalizedPath) return null;

        const cloudfrontStr = env.AWS_CLOUDFRONT_URL;
        if (cloudfrontStr) {
            try {
                const cdnHost = new URL(cloudfrontStr).hostname.toLowerCase();
                if (host === cdnHost || host.endsWith('.cloudfront.net') || host.endsWith('.esparex.com')) {
                    return normalizedPath;
                }
            } catch { /* ignore */ }
        }

        const bucketLower = activeBucket.toLowerCase();

        // Virtual-hosted style: bucket.s3.region.amazonaws.com/key
        if (host.startsWith(`${bucketLower}.s3.`) || host === `${bucketLower}.s3.amazonaws.com`) {
            return normalizedPath;
        }

        // Path-style: s3.region.amazonaws.com/bucket/key
        if ((host.startsWith('s3.') || host === 's3.amazonaws.com') && normalizedPath.startsWith(`${activeBucket}/`)) {
            return normalizedPath.slice(activeBucket.length + 1);
        }

        return null;
    } catch {
        return null;
    }
}

export async function deleteFromS3ByKey(key: string): Promise<boolean> {
    if (!key) return false;

    const activeBucket = getBucketName();
    if (!activeBucket) {
        throw new Error('S3_BUCKET_NAME environment variable is not defined');
    }

    try {
        const command = new DeleteObjectCommand({
            Bucket: activeBucket,
            Key: key
        });
        await s3Client.send(command);
        return true;
    } catch (error) {
        logger.error('Error deleting from S3:', error);
        return false;
    }
}

export async function deleteFromS3Url(url: string): Promise<boolean> {
    const key = extractS3KeyFromUrl(url);
    if (!key) return false;
    return deleteFromS3ByKey(key);
}
