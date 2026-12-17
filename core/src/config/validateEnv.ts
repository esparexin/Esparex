/* global NodeJS */
import { OtpProvider } from '@esparex/contracts';
import bootstrapLogger from '../utils/bootstrapLogger';
import { inferCookieDomainFromEnv, requiresSharedCookieDomain } from '../utils/originConfig';
import { isLocalRedisHost, resolveRedisConfig } from './redisConfig';
import { hasValue, validateS3BucketEnvAliasOrThrow } from './storageEnvironment';

export { validateS3BucketEnvAliasOrThrow, validateS3RuntimeEnvOrThrow } from './storageEnvironment';
const REQUIRED_PRODUCTION_ENV_VARS = [
    'RAZORPAY_WEBHOOK_SECRET',
    'OTP_HASH_SECRET',
    'JWT_SECRET',
    'REDIS_URL',
    'MONGODB_URI',
    'ADMIN_MONGODB_URI',
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'S3_BUCKET_NAME',
] as const;

const REQUIRED_RUNTIME_CRITICAL_ENV_VARS = [
    'MONGODB_URI',
    'REDIS_URL',
    'JWT_SECRET',
] as const;

const BLOCKED_PRODUCTION_FLAGS = [
    'AUTH_LOCAL_RELAXED',
    'ALLOW_DEFAULT_ADMIN_SEED',
    'ALLOW_DB_CONNECT',
    'ALLOW_SCHEDULER_QUEUE',
    'ALLOW_BOOT_AUTO_INDEX',
    'SENTRY_ENABLE_DEV',
    'FEED_DEBUG',
    'ENABLE_LOCAL_AUTO_APPROVE',
] as const;

const isEnabledFlag = (value: string | undefined): boolean =>
    (value || '').trim().toLowerCase() === 'true';

export function validateRuntimeCriticalEnvOrThrow(sourceEnv: NodeJS.ProcessEnv): void {
    if ((sourceEnv.NODE_ENV || 'development') === 'test') {
        return;
    }

    const missingVars = REQUIRED_RUNTIME_CRITICAL_ENV_VARS.filter((key) => !hasValue(sourceEnv[key]));
    if (missingVars.length > 0) {
        throw new Error(
            `Missing required runtime environment variables: ${missingVars.join(', ')}`
        );
    }
}

const hasWildcardCorsOrigin = (corsOrigin: string): boolean =>
    corsOrigin
        .split(',')
        .map(origin => origin.trim())
        .some(origin => origin === '*' || origin.includes('*'));

export function validateProductionEnvOrThrow(sourceEnv: NodeJS.ProcessEnv): void {
    validateS3BucketEnvAliasOrThrow(sourceEnv);

    if (sourceEnv.NODE_ENV !== 'production') {
        return;
    }

    const missingVars = REQUIRED_PRODUCTION_ENV_VARS.filter((key) => !hasValue(sourceEnv[key]));
    if (missingVars.length > 0) {
        throw new Error(
            `Missing required production environment variables: ${missingVars.join(', ')}`
        );
    }

    const mongodbUri = sourceEnv.MONGODB_URI || '';
    if (mongodbUri.includes('localhost') || mongodbUri.includes('127.0.0.1')) {
        throw new Error('MONGODB_URI cannot use localhost in production');
    }

    const adminMongodbUri = sourceEnv.ADMIN_MONGODB_URI || '';
    if (adminMongodbUri.includes('localhost') || adminMongodbUri.includes('127.0.0.1')) {
        throw new Error('ADMIN_MONGODB_URI cannot use localhost in production');
    }

    const redisConfig = resolveRedisConfig({
        REDIS_URL: sourceEnv.REDIS_URL,
        REDIS_HOST: sourceEnv.REDIS_HOST,
        REDIS_PORT: sourceEnv.REDIS_PORT,
        REDIS_DB: sourceEnv.REDIS_DB,
        REDIS_USERNAME: sourceEnv.REDIS_USERNAME,
        REDIS_PASSWORD: sourceEnv.REDIS_PASSWORD,
    });

    if (isLocalRedisHost(redisConfig.host)) {
        throw new Error('REDIS_URL/REDIS_HOST cannot use localhost in production');
    }

    bootstrapLogger.debug('[DIAGNOSTIC] NODE_ENV:', sourceEnv.NODE_ENV);
    bootstrapLogger.debug('[DIAGNOSTIC] ALLOW_REDIS raw:', typeof sourceEnv.ALLOW_REDIS, JSON.stringify(sourceEnv.ALLOW_REDIS));
    bootstrapLogger.debug('[DIAGNOSTIC] REDIS_URL exists:', hasValue(sourceEnv.REDIS_URL));
    bootstrapLogger.debug('[DIAGNOSTIC] REDIS_HOST exists:', hasValue(sourceEnv.REDIS_HOST));
    bootstrapLogger.debug('[DIAGNOSTIC] REDIS_PORT exists:', hasValue(sourceEnv.REDIS_PORT));
    bootstrapLogger.debug('[DIAGNOSTIC] REDIS_DB exists:', hasValue(sourceEnv.REDIS_DB));
    bootstrapLogger.debug('[DIAGNOSTIC] REDIS_USERNAME exists:', hasValue(sourceEnv.REDIS_USERNAME));
    bootstrapLogger.debug('[DIAGNOSTIC] REDIS_PASSWORD exists:', hasValue(sourceEnv.REDIS_PASSWORD));
    bootstrapLogger.debug('[DIAGNOSTIC] isLocalRedisHost:', isLocalRedisHost(redisConfig.host));
    bootstrapLogger.debug('[DIAGNOSTIC] process.env keys:', Object.keys(sourceEnv).filter(k => k.includes('REDIS') || k.includes('ENV')));

    if (!isEnabledFlag(sourceEnv.ALLOW_REDIS)) {
        throw new Error('ALLOW_REDIS must be true in production');
    }

    if (!redisConfig.username) {
        throw new Error('Redis ACL username is required in production');
    }

    const corsOrigin = sourceEnv.CORS_ORIGIN;
    if (!hasValue(corsOrigin)) {
        throw new Error('CORS_ORIGIN must be defined in production');
    }

    if (hasWildcardCorsOrigin(corsOrigin as string)) {
        throw new Error('CORS_ORIGIN cannot include wildcard (*) in production');
    }

    if (corsOrigin?.includes('localhost') || corsOrigin?.includes('127.0.0.1')) {
        throw new Error('CORS_ORIGIN cannot use localhost in production');
    }

    const runtimeOriginEnv = {
        NODE_ENV: sourceEnv.NODE_ENV,
        CORS_ORIGIN: sourceEnv.CORS_ORIGIN,
        COOKIE_DOMAIN: sourceEnv.COOKIE_DOMAIN,
        FRONTEND_URL: sourceEnv.FRONTEND_URL,
        FRONTEND_INTERNAL_URL: sourceEnv.FRONTEND_INTERNAL_URL,
        ADMIN_FRONTEND_URL: sourceEnv.ADMIN_FRONTEND_URL,
        ADMIN_URL: sourceEnv.ADMIN_URL,
    };

    if (!sourceEnv.COOKIE_DOMAIN?.trim()) {
        const inferredCookieDomain = inferCookieDomainFromEnv(runtimeOriginEnv);
        if (inferredCookieDomain) {
            sourceEnv.COOKIE_DOMAIN = inferredCookieDomain;
            bootstrapLogger.warn(
                `⚠️ COOKIE_DOMAIN was missing in production; inferred ${inferredCookieDomain} from configured origins.`
            );
        } else if (requiresSharedCookieDomain(runtimeOriginEnv)) {
            throw new Error('COOKIE_DOMAIN must be set in production for split-subdomain auth deployments');
        }
    }

    const otpProvider = (sourceEnv.OTP_PROVIDER || '').trim().toLowerCase();
    if (otpProvider !== OtpProvider.MSG91) {
        throw new Error(
            '🚨 SECURITY BLOCK: OTP_PROVIDER must be explicitly configured as "msg91" in production. ' +
            'Silently falling back to "test" static OTP mode in production is prohibited.'
        );
    }

    const rawUseDefaultOtp = (sourceEnv.USE_DEFAULT_OTP || '').trim().toLowerCase();
    const isRiskOverrideActive = (sourceEnv.PROD_RISK_OVERRIDE || '').trim().toLowerCase() === 'true';

    if (rawUseDefaultOtp === 'true') {
        if (isRiskOverrideActive) {
            bootstrapLogger.warn('⚠️  SECURITY WARNING: USE_DEFAULT_OTP is enabled in production via PROD_RISK_OVERRIDE. Static OTPs are active!');
        } else {
            throw new Error(
                '🚨 SECURITY BLOCK: USE_DEFAULT_OTP=true is not allowed in production. ' +
                'This flag enables authentication bypass with a static OTP for every user. ' +
                'Remove it from your production environment or set PROD_RISK_OVERRIDE=true if this is intentional for pre-launch testing.'
            );
        }
    }

    if ((sourceEnv.AUTH_BYPASS_OTP_LOCK || '').trim().toLowerCase() === 'true') {
        if (isRiskOverrideActive) {
            bootstrapLogger.warn('⚠️  SECURITY WARNING: AUTH_BYPASS_OTP_LOCK is enabled in production via PROD_RISK_OVERRIDE. Brute-force protection is disabled!');
        } else {
            throw new Error(
                '🚨 SECURITY BLOCK: AUTH_BYPASS_OTP_LOCK=true is not allowed in production. ' +
                'This flag disables OTP attempt-count locking, enabling brute-force attacks. ' +
                'Remove it from your production environment or set PROD_RISK_OVERRIDE=true if this is intentional for pre-launch testing.'
            );
        }
    }

    bootstrapLogger.info('✅ Production environment secrets and origin constraints validated');
}

export function validateProductionSafetyFlagsOrThrow(sourceEnv: NodeJS.ProcessEnv): void {
    if ((sourceEnv.NODE_ENV || 'development') !== 'production') {
        return;
    }

    const enabledUnsafeFlags = BLOCKED_PRODUCTION_FLAGS.filter((key) => isEnabledFlag(sourceEnv[key]));
    if (enabledUnsafeFlags.length > 0) {
        throw new Error(
            `Unsafe production flags enabled: ${enabledUnsafeFlags.join(', ')}`
        );
    }

    if (isEnabledFlag(sourceEnv.ENABLE_SWAGGER)) {
        throw new Error('ENABLE_SWAGGER=true is not allowed in production');
    }

    const logLevel = (sourceEnv.LOG_LEVEL || '').trim().toLowerCase();
    if (['debug', 'verbose', 'silly', 'trace'].includes(logLevel)) {
        throw new Error(`LOG_LEVEL=${logLevel} is not allowed in production`);
    }

    if ((sourceEnv.NODE_OPTIONS || '').includes('--inspect')) {
        throw new Error('NODE_OPTIONS includes --inspect in production');
    }

    bootstrapLogger.info('✅ Production safety flags validated');
}
