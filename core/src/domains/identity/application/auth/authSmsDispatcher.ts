import axios from 'axios';
import logger from '../../../../utils/logger';
import { env } from '../../../../config/env';
import { isStaticOtpBypassEnabled } from './authOtpHelpers';

import { MSG91_BASE_URL, mapProviderBodyError, mapProviderDispatchError, type ProviderDispatchResult } from './msg91Provider';
export { verifyOtpWithProvider, type ProviderDispatchResult } from './msg91Provider';

/**
 * Dispatch OTP via WhatsApp using MSG91 EsparexLogin OTP Widget API.
 * Phase requirement: WhatsApp OTP = ENABLED, SMS OTP = DISABLED.
 */
export const dispatchOtpWhatsApp = async (mobile: string): Promise<ProviderDispatchResult> => {
    if (isStaticOtpBypassEnabled()) {
        if (env.NODE_ENV === 'production') {
            logger.warn('[OTP] STATIC OTP BYPASS ACTIVE (TEST MODE) — WhatsApp dispatch skipped.');
        } else {
            logger.info('Static OTP fallback active — skipping WhatsApp dispatch', { phone: mobile.slice(-4) });
        }
        return { success: true, reqId: 'static-bypass-req-id' };
    }

    if (!env.MSG91_AUTH_KEY || !env.MSG91_WIDGET_ID) {
        if (env.NODE_ENV === 'production') {
            logger.error('MSG91 WhatsApp OTP provider not configured in production (missing MSG91_AUTH_KEY or MSG91_WIDGET_ID)');
            return {
                success: false,
                error: 'OTP authentication service is not properly configured.'
            };
        }
        logger.warn('MSG91 WhatsApp OTP provider not configured; dispatch skipped in dev mode', { phone: mobile.slice(-4) });
        return { success: true, reqId: 'dev-mock-req-id' };
    }

    try {
        const identifier = mobile.startsWith('+91')
            ? mobile.slice(1)
            : `91${mobile.replace(/\D/g, '').slice(-10)}`;

        const payload = {
            widgetId: env.MSG91_WIDGET_ID,
            identifier,
        };

        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        };
        if (env.MSG91_AUTH_KEY) {
            headers.authkey = env.MSG91_AUTH_KEY;
        }

        const response = await axios.post(
            `${MSG91_BASE_URL}/api/v5/widget/sendOtp`,
            payload,
            {
                headers,
                timeout: 8000
            }
        );

        const responseData = response.data as { type?: string; message?: string; reqId?: string; requestId?: string } | undefined;
        if (responseData?.type === 'success' || (response.status >= 200 && response.status < 300 && responseData?.type !== 'error')) {
            const rawMessage = responseData?.message;
            const messageIsId = typeof rawMessage === 'string' && /^[0-9a-zA-Z_-]{10,40}$/.test(rawMessage.trim());
            const reqId = responseData?.reqId || responseData?.requestId || (messageIsId ? rawMessage.trim() : undefined);
            logger.info('WhatsApp OTP dispatched successfully via MSG91 widget', {
                phone: mobile.slice(-4),
                hasReqId: Boolean(reqId)
            });
            return { success: true, reqId };
        }

        logger.warn('WhatsApp OTP dispatch returned non-success', {
            phone: mobile.slice(-4),
            type: responseData?.type,
            message: responseData?.message
        });
        return {
            success: false,
            error: responseData?.message || 'Failed to deliver OTP via WhatsApp.',
            providerStatus: response.status,
            providerCode: mapProviderBodyError(responseData?.type, responseData?.message)
        };
    } catch (err) {
        return dispatchFailure({ err, mobile, operation: 'dispatch' });
    }
};

/**
 * Retry/Resend OTP via WhatsApp using MSG91 EsparexLogin OTP Widget retry API.
 * MSG91 Channel 12 = WhatsApp.
 */
export const retryOtpWhatsApp = async (mobile: string, reqId?: string): Promise<ProviderDispatchResult> => {
    if (isStaticOtpBypassEnabled()) {
        return { success: true, reqId: 'static-bypass-req-id' };
    }

    if (!env.MSG91_AUTH_KEY || !env.MSG91_WIDGET_ID) {
        if (env.NODE_ENV === 'production') {
            return {
                success: false,
                error: 'OTP authentication service is not properly configured.'
            };
        }
        return { success: true, reqId: reqId || 'dev-mock-req-id' };
    }

    if (!reqId) {
        // Fallback to fresh sendOtp if no existing reqId
        return dispatchOtpWhatsApp(mobile);
    }

    try {
        const payload = {
            widgetId: env.MSG91_WIDGET_ID,
            reqId,
            retryChannel: 12 // 12 = WhatsApp in MSG91 OTP Widget
        };

        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        };
        if (env.MSG91_AUTH_KEY) {
            headers.authkey = env.MSG91_AUTH_KEY;
        }

        const response = await axios.post(
            `${MSG91_BASE_URL}/api/v5/widget/retryOtp`,
            payload,
            {
                headers,
                timeout: 8000
            }
        );

        const responseData = response.data as { type?: string; message?: string } | undefined;
        if (responseData?.type === 'success' || (response.status >= 200 && response.status < 300 && responseData?.type !== 'error')) {
            logger.info('WhatsApp OTP retry dispatched successfully via MSG91 widget', { phone: mobile.slice(-4) });
            return { success: true, reqId };
        }

        logger.warn('WhatsApp OTP retry returned non-success', {
            phone: mobile.slice(-4),
            type: responseData?.type,
            message: responseData?.message
        });
        return {
            success: false,
            error: responseData?.message || 'Failed to resend WhatsApp OTP.',
            providerStatus: response.status,
            providerCode: mapProviderBodyError(responseData?.type, responseData?.message)
        };
    } catch (err) {
        return dispatchFailure({ err, mobile, operation: 'retry' });
    }
};

function dispatchFailure({ err, mobile, operation }: {
    err: unknown;
    mobile: string;
    operation: 'dispatch' | 'retry';
}): ProviderDispatchResult {
    const message = err instanceof Error ? err.message : String(err);
    const { providerStatus, providerCode } = mapProviderDispatchError(err);
    const errData = axios.isAxiosError(err) ? (err.response?.data as { message?: string; type?: string; code?: string | number } | undefined) : undefined;
    const providerMessage = typeof errData?.message === 'string' ? errData.message : undefined;
    logger.error(`WhatsApp OTP ${operation} failed`, {
        phone: mobile.slice(-4),
        error: message,
        providerStatus,
        providerCode,
        providerMessage
    });
    return {
        success: false,
        error: operation === 'dispatch'
            ? 'Failed to deliver OTP via WhatsApp. Please try again.'
            : 'Failed to resend WhatsApp OTP. Please try again.',
        providerStatus,
        providerCode
    };
}
