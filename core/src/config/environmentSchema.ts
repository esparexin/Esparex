import { z } from 'zod';
import { adminPasswordSchema, optionalEmailSchema, OtpProvider } from '@esparex/contracts';

/**
 * Environment variable schema with strict validation
 */
export const envSchema = z.object({
    // 1. Runtime
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.string().default('5001').transform(Number).pipe(z.number().min(1000).max(65535)),
    CI: z.string().transform(val => val === 'true').prefault('false'),
    TZ: z.string().default('UTC'),
    PROCESS_ROLE: z.enum(['api', 'scheduler', 'worker']).default('api'),

    // 2. Database
    MONGODB_URI: z.string().url('Invalid MONGODB_URI'),
    ADMIN_MONGODB_URI: z.string().url('Invalid ADMIN_MONGODB_URI'),
    AUDIT_INDEX_DRIFT: z.string().transform(val => val === 'true').prefault('false'),
    ALLOW_BOOT_AUTO_INDEX: z.string().transform(val => val === 'true').prefault('false'),
    ALLOW_DB_CONNECT: z.string().transform(val => val === 'true').prefault('false'),

    // 3. Redis
    ALLOW_REDIS: z.string().transform(val => val.trim().toLowerCase() === 'true').prefault('false'),
    REDIS_HOST: z.string().default('localhost'),
    REDIS_PORT: z.string().default('6379').transform(Number).pipe(z.number()),
    REDIS_USERNAME: z.string().optional(),
    REDIS_PASSWORD: z.string().optional(),
    REDIS_URL: z.string().optional(),
    REDIS_DB: z.string().default('0').transform(Number).pipe(z.number()),
    REDIS_MODE: z.string().default('single'),

    // 4. Authentication
    JWT_SECRET: z.string()
        .min(32, 'JWT_SECRET must be at least 32 characters')
        .regex(/^[A-Za-z0-9+/=_-]+$/, 'JWT_SECRET contains invalid characters'),
    JWT_EXPIRES_IN: z.string().default('7d'),
    ADMIN_JWT_SECRET: z.string().optional(),
    ADMIN_SESSION_TTL_MS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    AUTH_LOCAL_RELAXED: z.string().transform(val => val === 'true').prefault('false'),
    ALLOW_DEFAULT_ADMIN_SEED: z.string().transform(val => val === 'true').prefault('false'),
    ADMIN_SEED_EMAIL: optionalEmailSchema,
    ADMIN_SEED_PASSWORD: z.union([adminPasswordSchema, z.literal('')]).optional(),

    // 5. WhatsApp OTP
    OTP_PROVIDER: z.nativeEnum(OtpProvider).default(OtpProvider.TEST),
    OTP_HASH_SECRET: z.string().optional(),
    HMAC_SECRET: z.string().min(32, 'HMAC_SECRET must be at least 32 characters').default('super_secret_fallback_key_for_dev_32char'),
    META_WHATSAPP_ACCESS_TOKEN: z.string().optional(),
    META_WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
    META_WHATSAPP_LANGUAGE_CODE: z.string().optional(),
    AUTH_BYPASS_OTP_LOCK: z.string().optional(),
    USE_DEFAULT_OTP: z.string().transform(val => val === 'true').prefault('false'),
    DEV_STATIC_OTP: z.string().default('123456'),
    ENABLE_LOCAL_AUTO_APPROVE: z.string().transform(val => val === 'true').prefault('false'),

    // 6. Cookies & Security
    COOKIE_DOMAIN: z.string().optional(),
    COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).optional(),
    COOKIE_SECURE: z.string().transform(val => val === 'true').optional(),

    // 7. CORS & URLs
    CORS_ORIGIN: z.string().default('http://localhost:3000,http://localhost:3001'),
    FRONTEND_URL: z.string().optional(),
    FRONTEND_INTERNAL_URL: z.string().optional(),
    INTERNAL_REVALIDATE_SECRET: z.string().optional(),
    REVALIDATE_SECRET: z.string().optional(),
    ADMIN_URL: z.string().optional(),
    ADMIN_FRONTEND_URL: z.string().optional(),

    // 8. Upload Storage (S3)
    STAGE_PHOTO_DIR: z.string().optional(),
    AWS_ACCESS_KEY_ID: z.string().optional(),
    AWS_SECRET_ACCESS_KEY: z.string().optional(),
    AWS_REGION: z.string().optional(),
    AWS_S3_BUCKET: z.string().optional(),
    S3_BUCKET_NAME: z.string().optional(),
    AWS_CLOUDFRONT_URL: z.string().optional(),
    DRY_RUN_S3_CLEANUP: z.string().transform(val => val === 'true').prefault('false'),

    // 9. Payments
    RAZORPAY_KEY_ID: z.string().optional(),
    RAZORPAY_KEY_SECRET: z.string().optional(),
    RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
    MOCK_PAYMENTS: z.string().transform(val => val === 'true').prefault('false'),

    // 10. Notifications & Firebase
    FIREBASE_PROJECT_ID: z.string().optional(),
    FIREBASE_CLIENT_EMAIL: z.string().email().optional(),
    FIREBASE_PRIVATE_KEY: z.string().optional(),
    FIREBASE_SERVICE_ACCOUNT_JSON: z.string().optional(),
    ALLOW_FIREBASE_ADMIN: z.string().transform(val => val === 'true').prefault('false'),

    // 11. AI & Risk Scoring
    AI_PROVIDER: z.enum(['gemini', 'openai']).default('gemini'),
    GEMINI_API_KEY: z.string().optional(),
    AI_MODEL: z.string().optional(),
    GEMINI_MODEL: z.string().optional(),
    AI_REQUEST_TIMEOUT_MS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    AI_MAX_IMAGE_BYTES: z.string().transform(Number).pipe(z.number().positive()).optional(),
    FRAUD_DECISION_TIMEOUT_MS: z.string().default('1200').transform(Number).pipe(z.number().min(100)),
    FRAUD_AUTO_SUSPEND_THRESHOLD: z.string().transform(Number).pipe(z.number().positive()).prefault('81'),

    // 12. Search & Feed
    ATLAS_LOCATION_SEARCH_INDEX: z.string().default('location_autocomplete'),
    ATLAS_CATALOG_SEARCH_INDEX: z.string().default('catalog_search'),
    FEED_DEBUG: z.string().transform(val => val === 'true').prefault('false'),
    HOME_FEED_WARM_LOCATIONS: z.string().optional(),
    ENABLE_STRICT_DUPLICATE_INDEX: z.string().transform(val => val === 'true').prefault('false'),
    DUPLICATE_ROLLOUT_MIGRATION_TAG: z.string().optional(),

    // 13. Sentry
    SENTRY_DSN: z.string().url().optional(),
    SENTRY_ENVIRONMENT: z.string().optional(),
    SENTRY_ENABLE_DEV: z.string().transform(val => val === 'true').prefault('false'),

    // 14. Email
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.string().transform(Number).pipe(z.number()).optional(),
    SMTP_USER: z.string().optional(),
    SMTP_PASSWORD: z.string().optional(),
    SMTP_FROM: z.string().email().optional(),

    // 15. Scheduler & Workers
    RUN_SCHEDULERS: z.string().transform(val => val === 'true').prefault('false'),
    ENABLE_SCHEDULER: z.string().transform(val => val === 'true').prefault('false'),
    ALLOW_SCHEDULER_QUEUE: z.string().transform(val => val === 'true').prefault('false'),

    // 16. Reliability & Monitoring
    RELIABILITY_ALERTS_ENABLED: z.string().transform(val => val !== 'false').prefault('true'),
    RELIABILITY_SLACK_WEBHOOK_URL: z.string().optional(),
    RELIABILITY_ALERT_EMAIL_TO: z.string().optional(),
    RELIABILITY_ALERT_THROTTLE_MS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_API_LATENCY_THRESHOLD_MS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_HIGH_ERROR_RATE_THRESHOLD: z.string().transform(val => parseFloat(val)).pipe(z.number().min(0).max(1)).optional(),
    RELIABILITY_ERROR_RATE_MIN_REQUESTS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_QUEUE_DELAY_THRESHOLD_MS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_DB_RESPONSE_THRESHOLD_MS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_SLO_WINDOW_MS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_SLO_API_MIN_SAMPLES: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_SLO_DB_MIN_SAMPLES: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_SLO_QUEUE_MIN_SAMPLES: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_SLO_RECOVERY_HYSTERESIS_RATIO: z.string().transform(val => parseFloat(val)).pipe(z.number().min(0.5).max(1)).optional(),
    RELIABILITY_QUEUE_FAILURE_SPIKE_THRESHOLD: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_QUEUE_FAILURE_WINDOW_MS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_API_USAGE_SPIKE_THRESHOLD: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_API_USAGE_SPIKE_WINDOW_MS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_RATE_LIMIT_ABUSE_THRESHOLD: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_REPEATED_FAILURE_THRESHOLD: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_REPEATED_FAILURE_WINDOW_MS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_WORKER_AUTO_RECOVERY_DELAY_MS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_WORKER_AUTO_RECOVERY_MAX_ATTEMPTS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_STARTUP_READINESS_TIMEOUT_MS: z.string().transform(Number).pipe(z.number().positive()).optional(),
    RELIABILITY_REDIS_RECOVERY_PROBE_TIMEOUT_MS: z.string().transform(Number).pipe(z.number().positive()).optional(),

    // 17. System Monitoring
    CONTAINER_MEMORY_LIMIT_MB: z.string().transform(Number).pipe(z.number().positive()).optional(),
    SYSTEM_MONITOR_WARN_RATIO: z.string().transform(val => parseFloat(val)).pipe(z.number().min(0.01).max(0.99)).optional(),

    // 18. Feature Flags
    ENABLE_SWAGGER: z.string().transform(val => val === 'true').prefault('true'),
    ENABLE_RATE_LIMITING: z.string().transform(val => val === 'true').prefault('true'),
    ENABLE_MAINTENANCE_MODE: z.string().transform(val => val === 'true').prefault('false'),

    // 19. Backups
    BACKUP_DIR: z.string().default('./backups'),
    BACKUP_RETENTION_DAYS: z.string().transform(Number).prefault('30'),
    BACKUP_CRON_SCHEDULE: z.string().default('0 2 * * *'),
    ENABLE_AUTO_BACKUPS: z.string().transform(val => val === 'true').prefault('false'),

    // 20. Other (Optional)
    IPAPI_KEY: z.string().optional(),
    ADMIN_RATE_LIMIT_MAX: z.string().transform(Number).pipe(z.number().positive()).optional(),
    ADMIN_MUTATION_RATE_LIMIT_MAX: z.string().transform(Number).pipe(z.number().positive()).optional(),
});
