import { type RuntimeOriginEnv, normalizeOrigin, inferCookieDomainFromEnv } from './cookieDomain';

export { normalizeOrigin, normalizeCookieDomainValue, inferCookieDomainFromEnv, requiresSharedCookieDomain } from './cookieDomain';
const DEFAULT_LOCAL_ALLOWED_ORIGINS = ['http://localhost:3000', 'http://localhost:3001'];

export const getAllowedOriginList = (sourceEnv: RuntimeOriginEnv): string[] => {
    const configuredAllowedOrigins = (sourceEnv.CORS_ORIGIN || '')
        .split(',')
        .map(normalizeOrigin)
        .filter(Boolean);

    const inferredCookieDomain = inferCookieDomainFromEnv(sourceEnv);
    const inferredOrigins = inferredCookieDomain
        ? [`https://${inferredCookieDomain}`, `https://admin.${inferredCookieDomain}`]
        : [];

    const configuredAppOrigins = [
        sourceEnv.FRONTEND_URL,
        sourceEnv.FRONTEND_INTERNAL_URL,
        sourceEnv.ADMIN_FRONTEND_URL,
        sourceEnv.ADMIN_URL,
    ]
        .map((origin) => origin?.trim())
        .filter((origin): origin is string => Boolean(origin))
        .map(normalizeOrigin);

    const origins = Array.from(
        new Set([
            ...configuredAllowedOrigins,
            ...inferredOrigins.map(normalizeOrigin),
            ...configuredAppOrigins,
        ])
    );

    if (origins.length > 0) {
        return origins;
    }

    return sourceEnv.NODE_ENV === 'production'
        ? []
        : DEFAULT_LOCAL_ALLOWED_ORIGINS;
};

export const DEFAULT_STATIC_ALLOWED_ORIGINS = [
    'https://esparex.in',
    'https://www.esparex.in',
    'https://admin.esparex.in',
    'https://admintest.esparex.in',
    'https://test.esparex.in',
    'admintest.esparex.in',
    'test.esparex.in',
    'https://api.esparex.in',
    'https://esparex-userfrontend.vercel.app',
    'https://esparex-admin-frontend.vercel.app',
];

export const isAllowedOrigin = (
    origin: string | undefined,
    allowedOriginsList: string[] = DEFAULT_STATIC_ALLOWED_ORIGINS,
    nodeEnv: string = 'production'
): boolean => {
    if (!origin) return true;

    if (nodeEnv === 'development' || nodeEnv === 'test') {
        const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(origin);
        if (isLocal) return true;
    }

    const normalized = normalizeOrigin(origin);
    const hostOnly = normalized.replace(/^https?:\/\//, '');
    const normalizedAllowed = allowedOriginsList.map(normalizeOrigin);

    return (
        normalizedAllowed.includes(normalized) ||
        normalizedAllowed.includes(`https://${normalized}`) ||
        normalizedAllowed.includes(hostOnly) ||
        normalizedAllowed.includes(`https://${hostOnly}`) ||
        /\.vercel\.app$/.test(normalized)
    );
};
