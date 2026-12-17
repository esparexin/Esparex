import { MetadataRoute } from 'next';
import logger from "@/lib/logger";
import { API_ROUTES } from "@/lib/api/routes";
import { CANONICAL_ORIGIN, toCanonicalUrl } from "@/lib/seo/canonicalHost";
import { getCanonicalCategorySlug } from "@/lib/seo/canonicalSlugs";
import { buildPublicListingDetailRoute } from '@/lib/publicListingRoutes';
import { fetchDynamicIds } from './sitemapEntries';

export { type SitemapItem, sanitiseSlug, formatSitemapDate, buildSitemapApiUrl, fetchDynamicIds } from './sitemapEntries';
// Enable Incremental Static Regeneration (ISR) with 1-hour edge caching
export const revalidate = 3600;

// Cache for 1 hour to reduce latency

/** Canonical base URL: strictly https://esparex.in across all environments */
export const BASE_URL = CANONICAL_ORIGIN;

/**
 * Patterns that must NEVER appear in /sitemap.xml
 */
export const FORBIDDEN_SITEMAP_PATTERNS: RegExp[] = [
    // Admin routes & subdomains
    /^\/admin(\/|$)/i,
    // Auth & Account namespaces
    /^\/account(\/|$)/i,
    /^\/profile(\/|$)/i,
    /^\/login(\/|$)/i,
    /^\/register(\/|$)/i,
    /^\/auth(\/|$)/i,
    // Messaging & Chat
    /^\/chat(\/|$)/i,
    /^\/messages(\/|$)/i,
    // Post / Create / Edit flows
    /^\/post-(ad|service|spare-part-listing)(\/|$)/i,
    /^\/edit-(ad|service|spare-part)(\/|$)/i,
    /^\/business\/edit(\/|$)/i,
    /^\/business\/register(\/|$)/i,
    /^\/business\/my-business(\/|$)/i,
    // User private dashboards
    /^\/my-ads(\/|$)/i,
    /^\/saved-ads(\/|$)/i,
    /^\/purchases(\/|$)/i,
    /^\/notifications(\/|$)/i,
    // System, API & Internal routes
    /^\/api(\/|$)/i,
    /^\/internal(\/|$)/i,
    /^\/_next(\/|$)/i,
    /^\/offline(\/|$)/i,
    /^\/unauthorized(\/|$)/i,
    // Redirect-only routes (must not be in sitemap)
    /^\/browse-(services|spare-parts)(\/|$)/i,
    /^\/spare-parts(\/|$)/i, // Canonical path is /spare-part-listings/...
    /^\/business$/i, // Bare /business is a 301 redirect to /
    /^\/category\/mobile-phones(\/|$)/i, // Canonical is /category/mobiles
    /^\/search(\/|$)/i, // Internal search results must not be in sitemap
];

/** Allowed static canonical public routes */
export const STATIC_CANONICAL_PATHS = [
    '/',
    '/about',
    '/contact',
    '/faq',
    '/how-it-works',
    '/privacy',
    '/safety-tips',
    '/services',
    '/site-map',
    '/terms',
] as const;

/**
 * Validates that a candidate sitemap URL is strictly canonical, HTTPS, on esparex.in,
 * contains no query strings/sensitive tokens, and corresponds to an allowed public route.
 */
export function isValidSitemapUrl(urlStr: string): boolean {
    if (!urlStr || typeof urlStr !== 'string') return false;

    let parsed: URL;
    try {
        parsed = new URL(urlStr);
    } catch {
        return false;
    }

    // 1. Strict Protocol: https only
    if (parsed.protocol !== 'https:') return false;

    // 2. Strict Hostname: exactly 'esparex.in', reject all subdomains (*.esparex.in, admin.esparex.in, etc.)
    if (parsed.hostname !== 'esparex.in') return false;

    // 3. No ports, credentials, hash, or query parameters
    if (parsed.port || parsed.username || parsed.password || parsed.hash || parsed.search) return false;

    const pathname = parsed.pathname;

    // 4. Must not match any forbidden path patterns
    for (const pattern of FORBIDDEN_SITEMAP_PATTERNS) {
        if (pattern.test(pathname)) return false;
    }

    // 5. Must strictly match canonical public route patterns
    const isRoot = pathname === '/' || pathname === '';
    const isAllowedStatic = (STATIC_CANONICAL_PATHS as readonly string[]).includes(pathname);
    const isAllowedCategory = /^\/category\/[a-z0-9-]+$/.test(pathname);
    const isAllowedAd = /^\/ads\/[a-z0-9-]+-[a-zA-Z0-9_-]+$/.test(pathname);
    const isAllowedBusiness = /^\/business\/[a-z0-9-]+-[a-zA-Z0-9_-]+$/.test(pathname);
    const isAllowedService = /^\/services\/[a-z0-9-]+-[a-zA-Z0-9_-]+$/.test(pathname);
    const isAllowedSparePart = /^\/spare-part-listings\/[a-z0-9-]+-[a-zA-Z0-9_-]+$/.test(pathname);
    const isAllowedSeller = /^\/seller\/[a-z0-9-]+-[a-zA-Z0-9_-]+$/.test(pathname);
    const isAllowedBrand = /^\/brands\/[a-z0-9-]+-[a-zA-Z0-9_-]+$/.test(pathname);
    const isAllowedModel = /^\/models\/[a-z0-9-]+-[a-zA-Z0-9_-]+$/.test(pathname);

    return (
        isRoot ||
        isAllowedStatic ||
        isAllowedCategory ||
        isAllowedAd ||
        isAllowedBusiness ||
        isAllowedService ||
        isAllowedSparePart ||
        isAllowedSeller ||
        isAllowedBrand ||
        isAllowedModel
    );
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // 1. Parallel Fetch all dynamic live marketplace inventory
    const [ads, businesses, services, spareParts] = await Promise.all([
        fetchDynamicIds(API_ROUTES.USER.LISTINGS, { listingType: 'ad', status: 'live' }, 'id', 'seoSlug'),
        fetchDynamicIds(API_ROUTES.USER.BUSINESSES_PUBLIC, {}, 'id', 'slug'),
        fetchDynamicIds(API_ROUTES.USER.LISTINGS, { listingType: 'service', status: 'live' }, 'id', 'slug'),
        fetchDynamicIds(API_ROUTES.USER.LISTINGS, { listingType: 'spare_part', status: 'live' }, 'id', 'slug'),
    ]);

    // 2. Static Public Canonical Routes (minimal: only valid loc entries)
    const staticRoutes: MetadataRoute.Sitemap = STATIC_CANONICAL_PATHS.map((path) => ({
        url: toCanonicalUrl(path),
    }));

    // 3. Dynamic Live Ads
    const adRoutes: MetadataRoute.Sitemap = ads.map((ad) => ({
        url: toCanonicalUrl(buildPublicListingDetailRoute({ ...ad, listingType: 'ad' })),
    }));

    // 4. Dynamic Live Businesses
    const businessRoutes: MetadataRoute.Sitemap = businesses.map((business) => ({
        url: toCanonicalUrl(`/business/${business.slug}-${business.id}`),
    }));

    // 5. Dynamic Live Services
    const serviceRoutes: MetadataRoute.Sitemap = services.map((service) => ({
        url: toCanonicalUrl(buildPublicListingDetailRoute({ ...service, listingType: 'service' })),
    }));

    // 6. Canonical Categories (Always map to canonical slug to prevent 301 redirects)
    const canonicalCategories = Array.from(new Set(['mobiles', 'tablets', 'laptops', 'spare-parts', 'accessories', 'wearables', 'led-tvs'].map(getCanonicalCategorySlug)));
    const categoryRoutes: MetadataRoute.Sitemap = canonicalCategories.map((cat) => ({
        url: toCanonicalUrl(`/category/${cat}`),
    }));

    // 7. Individual Spare Part Listing Pages (canonical slug-id format)
    const sparePartRoutes: MetadataRoute.Sitemap = spareParts.map((part) => ({
        url: toCanonicalUrl(buildPublicListingDetailRoute({ ...part, listingType: 'spare_part' })),
    }));

    // 8. Deduplicate and strictly validate all candidate routes
    // High-Quality Standard: Exclude empty catalog models, brands, and private curator accounts
    const seenUrls = new Set<string>();
    const allRoutes: MetadataRoute.Sitemap = [];
    const allCandidates = [
        ...staticRoutes,
        ...categoryRoutes,
        ...adRoutes,
        ...businessRoutes,
        ...serviceRoutes,
        ...sparePartRoutes,
    ];

    for (const route of allCandidates) {
        if (!isValidSitemapUrl(route.url)) {
            logger.warn(`[Sitemap] Dropped invalid URL: ${route.url}`);
            continue;
        }
        if (!seenUrls.has(route.url)) {
            seenUrls.add(route.url);
            allRoutes.push({ url: route.url });
        }
    }

    return allRoutes;
}
