import { env } from '../config/env';
import { imageDomainRegistry } from "@esparex/contracts";
import { STAGE_PHOTO_PREFIX, isStagePhotoName } from '@esparex/shared';
import { getBucketName, getStagePhotoDir } from './storageConfig';

const S3_PUBLIC_HOST_REGEX = new RegExp(imageDomainRegistry.s3PublicHostPattern, 'i');

const S3_PATH_STYLE_HOST_REGEX = new RegExp(imageDomainRegistry.s3PathStyleHostPattern, 'i');

export const IMAGE_PLACEHOLDER_URL = imageDomainRegistry.placeholderImageUrl;

const PLACEHOLDER_HOSTS = new Set(['placehold.co']);

const isHttpsUrl = (value: string): boolean => {
    try {
        const parsed = new URL(value);
        return parsed.protocol === 'https:';
    } catch {
        return false;
    }
};

export function isValidS3PublicImageUrl(url: string): boolean {
    if (!isHttpsUrl(url)) return false;

    try {
        const parsed = new URL(url);
        const host = parsed.hostname.toLowerCase();
        const pathname = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');
        if (!pathname) return false;

        const cloudfrontStr = env.AWS_CLOUDFRONT_URL;
        if (cloudfrontStr) {
            try {
                const cdnHost = new URL(cloudfrontStr).hostname.toLowerCase();
                if (host === cdnHost || host.endsWith('.cloudfront.net') || host.endsWith('.esparex.com')) {
                    return true;
                }
            } catch { /* ignore */ }
        }

        if (S3_PUBLIC_HOST_REGEX.test(host)) {
            return true;
        }

        if (!S3_PATH_STYLE_HOST_REGEX.test(host)) {
            return false;
        }

        const activeBucket = getBucketName();
        if (!activeBucket) return true;
        return pathname.startsWith(`${activeBucket}/`);
    } catch {
        return false;
    }
}

export function isValidPersistedImageUrl(url: string): boolean {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith(STAGE_PHOTO_PREFIX)) {
        return Boolean(getStagePhotoDir()) && isStagePhotoName(trimmed.slice(STAGE_PHOTO_PREFIX.length));
    }
    if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return false;

    if (trimmed.startsWith(imageDomainRegistry.placeholderImageUrl)) {
        return true;
    }

    // Unify frontend/backend whitelists by allowing explicitly defined remote patterns
    try {
        const parsed = new URL(trimmed);
        const host = parsed.hostname.toLowerCase();

        const isWhitelistedRemotePattern = imageDomainRegistry.nextRemotePatterns.some((pattern: { hostname: string }) => {
            const patternHost = pattern.hostname.toLowerCase();
            if (patternHost === host) return true;
            if (patternHost.startsWith('*.')) {
                return host.endsWith(patternHost.slice(1)) || host === patternHost.slice(2);
            }
            if (patternHost.startsWith('**.')) {
                return host.endsWith(patternHost.slice(2)) || host === patternHost.slice(3);
            }
            return false;
        });

        if (isWhitelistedRemotePattern) {
            return true;
        }
    } catch {
        // Ignore parsing errors and fallback to strictly checked S3 regexes below
    }

    return isValidS3PublicImageUrl(trimmed);
}

export function isPlaceholderImageUrl(url: string): boolean {
    if (!url || typeof url !== 'string') return false;

    try {
        const parsed = new URL(url.trim());
        return PLACEHOLDER_HOSTS.has(parsed.hostname.toLowerCase());
    } catch {
        return false;
    }
}
