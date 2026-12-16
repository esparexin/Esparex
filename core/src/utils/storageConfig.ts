import { S3Client } from '@aws-sdk/client-s3';
import { env } from '../config/env';

// ─────────────────────────────────────────────────────────────────────────────
// CONFIGURATION UNIFICATION
// ─────────────────────────────────────────────────────────────────────────────
const getAwsRegion = (): string => (env.AWS_REGION || 'ap-south-1').trim();

export const getS3BaseUrl = (bucket: string): string => {
    const cloudfrontUrl = env.AWS_CLOUDFRONT_URL;
    if (cloudfrontUrl) {
        return cloudfrontUrl.trim().replace(/\/$/, '');
    }
    return `https://${bucket}.s3.${getAwsRegion()}.amazonaws.com`;
};

export const s3Client = new S3Client({
    region: getAwsRegion(),
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY || '',
    },
});

export function getBucketName(): string {
    return (env.S3_BUCKET_NAME || env.AWS_S3_BUCKET || '').trim();
}

export const getStagePhotoDir = () =>
    env.NODE_ENV === 'development' && !getBucketName() ? env.STAGE_PHOTO_DIR : undefined;

export function getMissingS3UploadConfigKeys(): string[] {
    const requiredConfig = {
        AWS_ACCESS_KEY_ID: (env.AWS_ACCESS_KEY_ID || '').trim(),
        AWS_SECRET_ACCESS_KEY: (env.AWS_SECRET_ACCESS_KEY || '').trim(),
        AWS_REGION: (env.AWS_REGION || '').trim(),
        S3_BUCKET_NAME: getBucketName(),
    };

    return Object.entries(requiredConfig)
        .filter(([, value]) => !value)
        .map(([key]) => key);
}

export function isS3UploadConfigured(): boolean {
    return getMissingS3UploadConfigKeys().length === 0;
}
