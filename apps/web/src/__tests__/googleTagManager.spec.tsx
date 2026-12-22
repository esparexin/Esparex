import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Script from 'next/script';
import {
    GoogleTagManager,
    GoogleTagManagerNoscript,
} from '@/components/analytics/GoogleTagManager';

describe('GoogleTagManager', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it('renders nothing when NEXT_PUBLIC_GTM_ID is missing or invalid', () => {
        vi.stubEnv('NEXT_PUBLIC_GTM_ID', '');
        expect(GoogleTagManager()).toBeNull();
        expect(GoogleTagManagerNoscript()).toBeNull();

        expect(GoogleTagManager({ containerId: 'G-12345678' })).toBeNull();
        expect(GoogleTagManagerNoscript({ containerId: 'GTM-BAD";alert(1)' })).toBeNull();
    });

    it('renders the standard GTM bootstrap script and noscript iframe for a valid container ID', () => {
        vi.stubEnv('NEXT_PUBLIC_GTM_ID', ' gtm-pht8nbw3 ');

        const scriptElement = GoogleTagManager();
        expect(scriptElement).not.toBeNull();
        expect(scriptElement?.type).toBe(Script);
        expect(scriptElement?.props.id).toBe('google-tag-manager');
        expect(scriptElement?.props.strategy).toBe('afterInteractive');
        expect(scriptElement?.props.children).toContain("'gtm.start'");
        expect(scriptElement?.props.children).toContain("event:'gtm.js'");
        expect(scriptElement?.props.children).toContain('https://www.googletagmanager.com/gtm.js?id=');
        expect(scriptElement?.props.children).toContain("'GTM-PHT8NBW3'");

        const noscriptMarkup = renderToStaticMarkup(<GoogleTagManagerNoscript />);
        expect(noscriptMarkup).toContain('<noscript>');
        expect(noscriptMarkup).toContain('https://www.googletagmanager.com/ns.html?id=GTM-PHT8NBW3');
    });
});
