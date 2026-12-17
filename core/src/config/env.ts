/**
 * Environment Configuration & Validation
 *
 * This module validates all required environment variables at startup
 * and provides type-safe access to configuration values.
 *
 * @module config/env
 */
import { z } from 'zod';
import bootstrapLogger from '../utils/bootstrapLogger';
import { validateProductionSafetyFlagsOrThrow, validateProductionEnvOrThrow, validateRuntimeCriticalEnvOrThrow, validateS3BucketEnvAliasOrThrow, validateS3RuntimeEnvOrThrow } from './validateEnv';
import { loadEnvFiles } from './loadEnvFiles';
import { envSchema } from './environmentSchema';

// Load environment variables
loadEnvFiles({ cwd: process.cwd() });

/**
 * Validated environment configuration
 */
type EnvConfig = z.infer<typeof envSchema>;

/**
 * Validate environment variables and return typed config
 *
 * @throws {Error} If validation fails
 * @returns {EnvConfig} Validated configuration object
 */
function validateEnv(): EnvConfig {
    try {
        validateS3BucketEnvAliasOrThrow(process.env);
        validateS3RuntimeEnvOrThrow(process.env);
        validateRuntimeCriticalEnvOrThrow(process.env);
        if ((process.env.NODE_ENV || 'development') === 'production') {
            validateProductionEnvOrThrow(process.env);
            validateProductionSafetyFlagsOrThrow(process.env);
        }
        const config = envSchema.parse(process.env);

        // Additional security checks
        if (config.NODE_ENV === 'production') {
            // Production-specific validations
            if (config.JWT_SECRET.length < 64) {
                bootstrapLogger.warn('⚠️  WARNING: JWT_SECRET should be at least 64 characters in production');
            }

            if (config.JWT_SECRET.includes('change_me') || config.JWT_SECRET.includes('secret')) {
                throw new Error('🚨 SECURITY ERROR: Default JWT_SECRET detected in production! Generate a strong secret.');
            }

            if (!config.SENTRY_DSN) {
                bootstrapLogger.warn('⚠️  WARNING: SENTRY_DSN not configured. Error tracking disabled.');
            }
        }

        if (config.NODE_ENV === 'production' && !config.S3_BUCKET_NAME) {
            bootstrapLogger.warn('🚨 WARNING: S3 bucket is not configured in production!');
        }
        return config;
    } catch (error) {
        if (error instanceof z.ZodError) {
            bootstrapLogger.error('❌ Environment validation failed:');
            error.issues.forEach(err => {
                bootstrapLogger.error(`  - ${err.path.join('.')}: ${err.message}`);
            });
            throw new Error('Invalid environment configuration. Check .env file.');
        }
        throw error;
    }
}

/**
 * Validated and typed environment configuration
 * Available throughout the application
 */
export const env = validateEnv();

/**
 * Check if running in production
 */
export const isProduction = env.NODE_ENV === 'production';

/**
 * Check if running in development
 */
export const isDevelopment = env.NODE_ENV === 'development';

/**
 * Check if running in test
 */
export const isTest = env.NODE_ENV === 'test';

/**
 * Check if local testing auto-approval is enabled.
 * Strictly blocked in production environments.
 */
export const isLocalAutoApproveEnabled = (): boolean => {
    if ((process.env.NODE_ENV || env.NODE_ENV) === 'production') return false;
    const runtimeEnv = (process.env.APP_ENV || process.env.NEXT_PUBLIC_APP_ENV || process.env.VERCEL_ENV || process.env.RENDER_ENV || '').trim().toLowerCase();
    if (runtimeEnv === 'production' || runtimeEnv === 'prod') return false;
    return env.ENABLE_LOCAL_AUTO_APPROVE === true || process.env.ENABLE_LOCAL_AUTO_APPROVE === 'true';
};

// Log startup configuration (non-sensitive)
if (!isTest) {
    bootstrapLogger.info('✅ Environment configuration validated', {
        environment: env.NODE_ENV,
        port: env.PORT,
        corsOrigin: env.CORS_ORIGIN,
        swagger: env.ENABLE_SWAGGER ? 'enabled' : 'disabled',
        rateLimiting: env.ENABLE_RATE_LIMITING ? 'enabled' : 'disabled',
        maintenanceMode: env.ENABLE_MAINTENANCE_MODE ? 'ON' : 'OFF',
        schedulerJobs: env.RUN_SCHEDULERS ? 'enabled' : 'disabled',
        processRole: env.PROCESS_ROLE
    });

    if (isDevelopment && process.env.STARTUP_VERBOSE === 'true') {
        bootstrapLogger.info('\n💡 To generate a secure JWT secret for production, run:');
        bootstrapLogger.info('   node -e "const crypto=require(\'crypto\'); process.stdout.write(crypto.randomBytes(64).toString(\'base64\'))"');
    }
}

export default env;
