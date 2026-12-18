import logger from "@/lib/logger";
import { API_V1_BASE_PATH, DEFAULT_LOCAL_API_ORIGIN } from "@/lib/api/routes";

// Use internal backend URL for faster server-side fetches if available
const API_URL = process.env.BACKEND_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || `${DEFAULT_LOCAL_API_ORIGIN}${API_V1_BASE_PATH}`;

export type SitemapItem = {
    id: string | number;
    slug?: string;
    title?: string;
    status?: string;
    isActive?: boolean;
    isDeleted?: boolean;
};

/**
 * Sanitises a slug for use in a sitemap URL.
 * Strips parentheses and characters invalid in RFC 3986 paths.
 */
export function sanitiseSlug(raw: string): string {
    if (!raw) return '';
    return raw
        .toLowerCase()
        .replace(/[()]/g, '')
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-{2,}/g, '-')
        .replace(/^-|-$/g, '');
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null;

/**
 * Formats date to W3C format without milliseconds.
 */
export const formatSitemapDate = (date: string | Date | undefined): string => {
    const d = date ? new Date(date) : new Date();
    return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
};

/**
 * Safely constructs URL with query parameters avoiding double-? or malformed query strings
 */
export function buildSitemapApiUrl(
    baseUrl: string,
    endpoint: string,
    params: Record<string, string> = {}
): string {
    const base = new URL(baseUrl);
    if (base.pathname === '/') base.pathname = API_V1_BASE_PATH;
    if (!base.pathname.endsWith('/')) base.pathname += '/';
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    const urlObj = new URL(cleanEndpoint, base);

    // Contract-safe defaults: /businesses max 50 (no page), others max 100
    const isBusiness = cleanEndpoint.startsWith('businesses');
    const defaultLimit = isBusiness ? '50' : '100';

    urlObj.searchParams.set('limit', params.limit || defaultLimit);
    if (!isBusiness && !params.page) {
        urlObj.searchParams.set('page', '1');
    }

    for (const [key, value] of Object.entries(params)) {
        if (key === 'page' && isBusiness) continue;
        urlObj.searchParams.set(key, value);
    }
    return urlObj.toString();
}

export async function fetchDynamicIds(
    endpoint: string,
    params: Record<string, string> = {},
    key = 'id',
    slugKey?: string
): Promise<SitemapItem[]> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
        const fullUrl = buildSitemapApiUrl(API_URL, endpoint, params);
        const res = await fetch(fullUrl, {
            signal: controller.signal,
            next: { revalidate: 3600 },
            headers: {
                Accept: 'application/json',
                'X-App-Source': 'sitemap-generator',
            },
        });

        if (!res.ok) {
            logger.error(`[Sitemap] Fetch failed for ${endpoint}: HTTP ${res.status} ${res.statusText}`);
            return [];
        }

        const data = await res.json();
        if (isRecord(data) && (data.success === false || data.error)) {
            logger.error(`[Sitemap] API error for ${endpoint}: ${String(data.error || data.message || 'unknown error')}`);
            return [];
        }

        // Handle various response formats:
        // 1. { data: [...] } (Standard Paginated)
        // 2. { data: { items: [...] } } (Standard Paginated V2)
        // 3. { output: { items: [...] } } (nested response envelope)
        const items = data.data?.items || data.data || data.output?.items || data.output || [];

        if (!Array.isArray(items)) {
            logger.warn(`[Sitemap] Non-array items received for ${endpoint}`);
            return [];
        }

        return items
            .map((item: unknown): SitemapItem | null => {
                if (!isRecord(item)) return null;

                // Exclude draft / deleted / inactive / unpublished / non-indexable content
                if (item.isDeleted === true || item.deleted === true || Boolean(item.deletedAt)) {
                    return null;
                }
                if (item.isActive === false || item.disabled === true) {
                    return null;
                }
                if (item.noindex === true || item.indexable === false) {
                    return null;
                }
                if (typeof item.status === 'string') {
                    const statusLower = item.status.toLowerCase();
                    const allowedStatuses = ['live', 'active', 'published'];
                    if (!allowedStatuses.includes(statusLower)) {
                        return null;
                    }
                }

                // Validate ID
                const rawId = item[key] ?? item.id ?? item._id;
                if (rawId === undefined || rawId === null) return null;
                const idStr = String(rawId).trim();
                if (!idStr || !/^[a-zA-Z0-9_-]+$/.test(idStr)) {
                    return null;
                }

                // Validate and sanitize slug
                const rawSlug = slugKey && typeof item[slugKey] === 'string' ? item[slugKey] : undefined;
                if (params.listingType && !rawSlug) {
                    return {
                        id: idStr,
                        slug: typeof item.seoSlug === 'string' ? sanitiseSlug(item.seoSlug) : undefined,
                        title: typeof item.title === 'string' ? item.title : undefined,
                    };
                }
                const cleanSlug = sanitiseSlug(rawSlug || idStr);
                if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug)) {
                    return null;
                }

                return {
                    id: idStr,
                    slug: cleanSlug,
                };
            })
            .filter((item): item is SitemapItem => item !== null);
    } catch (e: unknown) {
        const errMessage = e instanceof Error ? e.message : String(e);
        logger.error(`[Sitemap] Fetch error for ${endpoint}: ${errMessage}`);
        return [];
    } finally {
        clearTimeout(timeoutId);
    }
}
