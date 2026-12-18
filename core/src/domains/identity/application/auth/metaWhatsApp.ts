import axios from 'axios';
import { env } from '../../../../config/env';
import { createFailure, type AuthFailure } from './authOtpHelpers';

const templateName = 'esparex_auth_otp';
const graphApi = 'https://graph.facebook.com/v25.0';

function deliveryFailure(status?: number, timeout = false): AuthFailure {
    const rejected = status === 401 || status === 403;
    return createFailure(502, 'Could not send WhatsApp code. Please try again.', {
        code: rejected ? 'OTP_PROVIDER_AUTH_REJECTED' : timeout ? 'OTP_PROVIDER_TIMEOUT' : 'OTP_PROVIDER_ERROR',
        providerStatus: status,
    });
}

// A message ID means Meta accepted the request. It is never proof of identity.
export async function dispatchOtpWhatsApp({ mobile, otp }: { mobile: string; otp: string }): Promise<AuthFailure | null> {
    const { META_WHATSAPP_ACCESS_TOKEN: token, META_WHATSAPP_PHONE_NUMBER_ID: phoneId,
        META_WHATSAPP_LANGUAGE_CODE: language } = env;
    if (!token || !phoneId || !/^\d+$/.test(phoneId) || !language || !/^\+91\d{10}$/.test(mobile)) {
        return deliveryFailure();
    }
    const parameters = [{ type: 'text', text: otp }];
    const payload = {
        messaging_product: 'whatsapp',
        to: mobile.slice(1),
        type: 'template',
        template: {
            name: templateName,
            language: { code: language },
            components: [
                { type: 'body', parameters },
                { type: 'button', sub_type: 'url', index: '0', parameters },
            ],
        },
    };
    try {
        const { data, status } = await axios.post<{
            messages?: { id?: string; message_status?: string }[];
            error?: { code?: number };
        }>(`${graphApi}/${phoneId}/messages`, payload, {
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            timeout: 8000,
            maxRedirects: 0,
        });
        const message = data?.messages?.[0];
        if (status !== 200 || data?.error || typeof message?.id !== 'string' || !message.id.trim()
            || (message.message_status !== undefined && message.message_status !== 'accepted')) {
            return deliveryFailure(status);
        }
        return null;
    } catch (error) {
        // Axios errors contain the bearer token, recipient and plaintext OTP.
        if (!axios.isAxiosError(error)) return deliveryFailure();
        return deliveryFailure(error.response?.status, error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT');
    }
}
