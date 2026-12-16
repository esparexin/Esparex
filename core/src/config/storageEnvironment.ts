import bootstrapLogger from '../utils/bootstrapLogger';

const REQUIRED_S3_RUNTIME_ENV_VARS = [
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'AWS_REGION',
    'S3_BUCKET_NAME',
] as const;

const AWS_ACCESS_KEY_ID_PATTERN = /^(AKIA|ASIA|AIDA|AROA)[A-Z0-9]{16}$/;

const AWS_SECRET_ACCESS_KEY_PATTERN = /^[A-Za-z0-9/+=]{40}$/;

export const hasValue = (value: string | undefined): boolean =>
    typeof value === 'string' && value.trim().length > 0;

export function validateS3BucketEnvAliasOrThrow(sourceEnv: NodeJS.ProcessEnv): void {
    const legacyBucket = sourceEnv.AWS_S3_BUCKET?.trim();
    const canonicalBucket = sourceEnv.S3_BUCKET_NAME?.trim();

    if (legacyBucket && !canonicalBucket) {
        bootstrapLogger.warn(
            '⚠️  DEPRECATION: AWS_S3_BUCKET is deprecated. Please rename it to S3_BUCKET_NAME in your environment configuration.'
        );
        sourceEnv.S3_BUCKET_NAME = legacyBucket;
        return;
    }

    if (legacyBucket && canonicalBucket && legacyBucket !== canonicalBucket) {
        bootstrapLogger.info(
            'ℹ️  S3 CONFIG: Both AWS_S3_BUCKET and S3_BUCKET_NAME are set. Using S3_BUCKET_NAME.'
        );
    }
}

export function validateS3RuntimeEnvOrThrow(sourceEnv: NodeJS.ProcessEnv): void {
    const nodeEnv = sourceEnv.NODE_ENV || 'development';

    if (nodeEnv === 'test') {
        return;
    }

    const anyS3RuntimeVarProvided = REQUIRED_S3_RUNTIME_ENV_VARS.some((key) => hasValue(sourceEnv[key]));
    const shouldEnforceRuntimeS3Validation = nodeEnv === 'production' || anyS3RuntimeVarProvided;

    if (!shouldEnforceRuntimeS3Validation) {
        return;
    }

    const missingVars = REQUIRED_S3_RUNTIME_ENV_VARS.filter((key) => !hasValue(sourceEnv[key]));
    if (missingVars.length > 0) {
        throw new Error(
            `Missing required S3 environment variables: ${missingVars.join(', ')}`
        );
    }

    const accessKeyId = (sourceEnv.AWS_ACCESS_KEY_ID || '').trim();
    const secretAccessKey = (sourceEnv.AWS_SECRET_ACCESS_KEY || '').trim();

    const accessKeyLooksValid = AWS_ACCESS_KEY_ID_PATTERN.test(accessKeyId);
    const secretKeyLooksValid = AWS_SECRET_ACCESS_KEY_PATTERN.test(secretAccessKey);

    if (!accessKeyLooksValid && AWS_ACCESS_KEY_ID_PATTERN.test(secretAccessKey) && AWS_SECRET_ACCESS_KEY_PATTERN.test(accessKeyId)) {
        throw new Error(
            'Invalid S3 configuration: AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY appear swapped.'
        );
    }

    if (!accessKeyLooksValid) {
        throw new Error(
            'Invalid S3 configuration: AWS_ACCESS_KEY_ID format is invalid.'
        );
    }

    if (!secretKeyLooksValid) {
        throw new Error(
            'Invalid S3 configuration: AWS_SECRET_ACCESS_KEY format is invalid.'
        );
    }
}
