import { API_ROUTES } from './routes';
import { AxiosRequestConfig } from 'axios';

export interface EsparexRequestConfig extends AxiosRequestConfig {
    skipHealthCheck?: boolean;
    silent?: boolean;
    _csrfRetry?: boolean;
    _retryCount?: number;
    maxRetries?: number;
}

function normalizeRequestPath(url?: string): string {
    if (!url) return '';

    try {
        const pathname = new URL(url, 'http://localhost').pathname;
        return pathname
            .replace(/^\/+/, '')
            .replace(/^api\/v1\/?/i, '')
            .replace(/\/+$/, '');
    } catch {
        return url
            .replace(/^\/+/, '')
            .replace(/^api\/v1\/?/i, '')
            .replace(/[?#].*$/, '')
            .replace(/\/+$/, '');
    }
}

export function isListingDetailRequest(url?: string, method?: string): boolean {
    if ((method ?? 'get').toLowerCase() !== 'get') return false;

    const match = normalizeRequestPath(url).match(/^listings\/([^/]+)$/i);
    if (!match) return false;

    const identifier = match[1]?.trim().toLowerCase();
    return Boolean(identifier && identifier !== 'mine');
}

export function shouldSuppressPopupForApiError(
    status: number | undefined,
    requestConfig?: Pick<EsparexRequestConfig, 'url' | 'method'>
): boolean {
    return status === 404 && isListingDetailRequest(requestConfig?.url?.toString(), requestConfig?.method);
}

export function isSendOtpRequest(url?: string): boolean {
    if (!url) return false;
    const normalized = normalizeRequestPath(url);
    return (
        normalized === API_ROUTES.USER.SEND_OTP ||
        normalized.endsWith(`/${API_ROUTES.USER.SEND_OTP}`) ||
        url.replace(/^\//, '').includes(API_ROUTES.USER.SEND_OTP)
    );
}

export function isAuthMutationRequest(url?: string): boolean {
    if (!url) return false;
    if (isSendOtpRequest(url)) return true;
    const normalized = normalizeRequestPath(url);
    return (
        normalized === 'auth/verify-otp' ||
        normalized.endsWith('/auth/verify-otp') ||
        normalized === 'auth/cancel-otp' ||
        normalized.endsWith('/auth/cancel-otp') ||
        url.replace(/^\//, '').includes('auth/verify-otp') ||
        url.replace(/^\//, '').includes('auth/cancel-otp')
    );
}
