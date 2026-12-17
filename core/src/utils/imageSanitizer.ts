import logger from './logger';
import { isPlaceholderImageUrl, isValidPersistedImageUrl, IMAGE_PLACEHOLDER_URL } from './imageUrlPolicy';

type SanitizePersistedImageOptions = {
    fallbackToPlaceholder?: boolean;
    allowPlaceholder?: boolean;
};

const normalizeSanitizeOptions = (
    options: boolean | SanitizePersistedImageOptions | undefined
): Required<SanitizePersistedImageOptions> => {
    if (typeof options === 'boolean') {
        return {
            fallbackToPlaceholder: options,
            allowPlaceholder: true,
        };
    }

    return {
        fallbackToPlaceholder: options?.fallbackToPlaceholder ?? true,
        allowPlaceholder: options?.allowPlaceholder ?? true,
    };
};

export function sanitizePersistedImageUrls(
    urls: string[],
    options: boolean | SanitizePersistedImageOptions = true
): string[] {
    const { fallbackToPlaceholder, allowPlaceholder } = normalizeSanitizeOptions(options);
    const sanitized = urls
        .filter((url): url is string => typeof url === 'string')
        .map((url) => url.trim())
        .filter((url) => {
            if (!allowPlaceholder && isPlaceholderImageUrl(url)) {
                logger.warn('Filtered placeholder image URL from persistence payload', { url });
                return false;
            }
            const allowed = isValidPersistedImageUrl(url);
            if (!allowed) {
                logger.warn('Filtered invalid image URL from persistence payload', { url });
            }
            return allowed;
        });

    if (sanitized.length > 0) return sanitized;
    return fallbackToPlaceholder ? [IMAGE_PLACEHOLDER_URL] : [];
}

export const sanitizeStoredImageUrls = (urls: string[]): string[] => {
    // We relax placeholder filtering here.
    // Even if S3 is configured, we allow placeholders (e.g. from tests or previously stored data)
    // to prevent stripping the images array entirely if no real S3 images are found.
    return sanitizePersistedImageUrls(urls, {
        fallbackToPlaceholder: true,
        allowPlaceholder: true,
    });
};
