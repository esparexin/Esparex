import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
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

    it('renders the SSR head Google tag script, init script, and noscript iframe for a valid container ID', () => {
        vi.stubEnv('NEXT_PUBLIC_GTM_ID', ' gtm-pht8nbw3 ');

        const headMarkup = renderToStaticMarkup(<GoogleTagManager />);
        expect(headMarkup).toContain('<script async="" src="https://www.googletagmanager.com/gtm.js?id=GTM-PHT8NBW3"></script>');
        expect(headMarkup).toContain("gtag('js', new Date())");
        expect(headMarkup).toContain("'gtm.start'");
        expect(headMarkup).toContain("event: 'gtm.js'");

        const noscriptMarkup = renderToStaticMarkup(<GoogleTagManagerNoscript />);
        expect(noscriptMarkup).toContain('<noscript>');
        expect(noscriptMarkup).toContain('https://www.googletagmanager.com/ns.html?id=GTM-PHT8NBW3');
    });
});
