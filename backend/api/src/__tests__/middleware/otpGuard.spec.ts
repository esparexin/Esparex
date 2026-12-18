import { OtpProvider } from '@esparex/contracts';
import {
    getOtpGuardState,
    otpHealthCheck,
    validateOtpConfiguration,
} from '../../middleware/otpGuard';

const production = {
    isProduction: true,
    otpProvider: OtpProvider.META,
    accessToken: 'fixture-token',
    phoneNumberId: '100000000000001',
    languageCode: 'en',
};

describe('Direct WhatsApp startup checks', () => {
    it('accepts complete configuration', () => {
        validateOtpConfiguration(production);
        expect(otpHealthCheck().status).toBe('healthy');
    });

    it.each([
        [{ accessToken: '' }, 'META_WHATSAPP_ACCESS_TOKEN'],
        [{ phoneNumberId: undefined }, 'META_WHATSAPP_PHONE_NUMBER_ID'],
        [{ phoneNumberId: 'invalid/path' }, 'META_WHATSAPP_PHONE_NUMBER_ID'],
        [{ languageCode: '' }, 'META_WHATSAPP_LANGUAGE_CODE'],
        [{ languageCode: 'fr' }, 'META_WHATSAPP_LANGUAGE_CODE'],
        [{ otpProvider: OtpProvider.TEST }, 'prohibited in production'],
    ] as const)('fails closed for %o', (change, reason) => {
        validateOtpConfiguration(production);
        expect(() => validateOtpConfiguration({ ...production, ...change })).toThrow(reason);
        expect(getOtpGuardState().isSafeToProceed).toBe(false);
        expect(otpHealthCheck().status).toBe('critical');
    });

    it('allows local test mode without Meta credentials', () => {
        validateOtpConfiguration({ isProduction: false, otpProvider: OtpProvider.TEST });
        expect(getOtpGuardState().isConfigured).toBe(true);
    });
});
