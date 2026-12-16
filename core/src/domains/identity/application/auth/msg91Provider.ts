import axios from 'axios';
import logger from '../../../../utils/logger';
import { env } from '../../../../config/env';
import { isStaticOtpBypassEnabled } from './authOtpHelpers';

type OtpProviderErrorCode =
    | 'OTP_PROVIDER_AUTH_REJECTED'
    | 'OTP_PROVIDER_TIMEOUT'
    | 'OTP_PROVIDER_ERROR';

export interface ProviderDispatchResult {
    success: boolean;
    reqId?: string;
    error?: string;
    /** Raw HTTP status returned by the provider (e.g. 403). Surfaced so provider
     *  rejections are never collapsed into a generic 502 again. */
    providerStatus?: number;
    /** Stable machine-readable provider failure class. */
    providerCode?: OtpProviderErrorCode;
}

interface ProviderVerifyResult {
    success: boolean;
    error?: string;
    isExpired?: boolean;
    isInvalid?: boolean;
    providerStatus?: number;
    providerCode?: OtpProviderErrorCode;
}

/**
 * Classify a provider transport failure. MSG91 answers credential/throttle
 * rejections with HTTP 401/403 (not the HTTP-200 AuthenticationFailure body),
 * so those must map to OTP_PROVIDER_AUTH_REJECTED explicitly.
 */
export const mapProviderDispatchError = (err: unknown): { providerStatus?: number; providerCode: OtpProviderErrorCode } => {
    const providerStatus = axios.isAxiosError(err) ? err.response?.status : undefined;
    if (providerStatus === 401 || providerStatus === 403) {
        return { providerStatus, providerCode: 'OTP_PROVIDER_AUTH_REJECTED' };
    }
    const axiosCode = axios.isAxiosError(err) ? err.code : undefined;
    const message = err instanceof Error ? err.message : String(err);
    if (axiosCode === 'ECONNABORTED' || axiosCode === 'ETIMEDOUT' || /timeout/i.test(message)) {
        return { providerStatus, providerCode: 'OTP_PROVIDER_TIMEOUT' };
    }
    return { providerStatus, providerCode: 'OTP_PROVIDER_ERROR' };
};

/**
 * Classify a non-success provider body (HTTP 200 with type:"error").
 * MSG91 returns {"type":"error","code":"201","message":"AuthenticationFailure"}
 * for a bad/expired authkey.
 */
export const mapProviderBodyError = (type?: string, message?: string): OtpProviderErrorCode => {
    if (type === 'error' && /auth/i.test(message || '')) {
        return 'OTP_PROVIDER_AUTH_REJECTED';
    }
    return 'OTP_PROVIDER_ERROR';
};

/**
 * Canonical MSG91 control-panel API base URL for v5 OTP Widget operations.
 */
export const MSG91_BASE_URL = 'https://control.msg91.com';

/**
 * Server-side OTP verification with MSG91 OTP Widget API.
 * Keeps verification ownership on the backend.
 */
export const verifyOtpWithProvider = async (reqId: string, otp: string): Promise<ProviderVerifyResult> => {
    if (isStaticOtpBypassEnabled()) {
        return { success: true };
    }

    if (!env.MSG91_AUTH_KEY || !env.MSG91_WIDGET_ID) {
        if (env.NODE_ENV === 'production') {
            return {
                success: false,
                error: 'OTP authentication service is not properly configured.'
            };
        }
        return { success: true };
    }

    try {
        const payload = {
            widgetId: env.MSG91_WIDGET_ID,
            reqId,
            otp
        };

        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        };
        if (env.MSG91_AUTH_KEY) {
            headers.authkey = env.MSG91_AUTH_KEY;
        }

        const response = await axios.post(
            `${MSG91_BASE_URL}/api/v5/widget/verifyOtp`,
            payload,
            {
                headers,
                timeout: 8000
            }
        );

        const data = response.data as { type?: string; message?: string } | undefined;
        const msg = (data?.message || '').toLowerCase();

        if (data?.type === 'success' || msg.includes('success') || msg.includes('verified')) {
            return { success: true };
        }

        if (msg.includes('expired')) {
            return { success: false, isExpired: true, error: 'OTP has expired.' };
        }

        if (msg.includes('not match') || msg.includes('invalid') || msg.includes('incorrect')) {
            return { success: false, isInvalid: true, error: 'Invalid OTP.' };
        }

        return {
            success: false,
            isInvalid: true,
            error: data?.message || 'Invalid OTP.'
        };
    } catch (err: unknown) {
        const errData = (axios.isAxiosError(err) ? err.response?.data : undefined) as { type?: string; message?: string } | undefined;
        const errMessage = (errData?.message || (err instanceof Error ? err.message : String(err))).toLowerCase();

        if (errMessage.includes('expired')) {
            return { success: false, isExpired: true, error: 'OTP has expired.' };
        }
        if (errMessage.includes('not match') || errMessage.includes('invalid') || errMessage.includes('incorrect')) {
            return { success: false, isInvalid: true, error: 'Invalid OTP.' };
        }

        const { providerStatus, providerCode } = mapProviderDispatchError(err);
        const providerMessage = typeof errData?.message === 'string' ? errData.message : undefined;
        logger.error('MSG91 server-side OTP verification request failed', {
            error: errMessage,
            providerStatus,
            providerCode,
            providerMessage
        });
        return {
            success: false,
            error: 'Server-side OTP verification failed. Please try again.',
            providerStatus,
            providerCode
        };
    }
};
