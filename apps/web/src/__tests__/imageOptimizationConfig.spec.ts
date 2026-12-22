import { afterEach, describe, it, expect, vi } from 'vitest';

describe('Image Optimization Configuration', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
        vi.resetModules();
    });

    it('allows local photo queries only on the isolated stage route', async () => {
        vi.stubEnv('NODE_ENV', 'development');
        vi.stubEnv('STAGE_PHOTO_DIR', '/tmp/test-photos');
        const { images } = await import('../../nextImages.mjs');
        expect(images).toHaveProperty('localPatterns', [
            { pathname: '**', search: '' },
            { pathname: '/api/upload/ad-image' },
        ]);
    });

    it.each(['development', 'production'])('keeps Next defaults outside staging (%s)', async mode => {
        vi.stubEnv('NODE_ENV', mode);
        vi.stubEnv('STAGE_PHOTO_DIR', mode === 'production' ? '/tmp/test-photos' : undefined);
        const { images } = await import('../../nextImages.mjs');
        expect(images).not.toHaveProperty('localPatterns');
    });

    it('verifies AVIF and WebP image formats are configured', async () => {
        const nextConfig = await import('../../next.config.mjs');
        const config = nextConfig.default;

        expect(config.images).toBeDefined();
        expect(config.images!.formats).toEqual(['image/avif', 'image/webp']);
    });

    it('verifies SVG security policies remain enabled', async () => {
        const nextConfig = await import('../../next.config.mjs');
        const config = nextConfig.default;

        expect(config.images!.dangerouslyAllowSVG).toBe(true);
    });
});

describe('Web content security policy', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
        vi.resetModules();
    });

    async function policy(api: string, appEnv = 'production') {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubEnv('NEXT_PUBLIC_APP_ENV', appEnv);
        vi.stubEnv('NEXT_PUBLIC_API_URL', api);
        const { default: config } = await import('../../next.config.mjs');
        const rules = await config.headers?.() ?? [];
        const csp = rules.flatMap(rule => rule.headers).find(header => header.key === 'Content-Security-Policy');
        expect(csp).toBeDefined();
        return csp!.value;
    }

    it('limits active content and retains the configured secure API and socket', async () => {
        const csp = await policy('https://api.example.test/api/v1');
        expect(csp).toContain('https://api.example.test wss://api.example.test');
        expect(csp).toContain('https://www.googletagmanager.com');
        expect(csp).toContain('https://www.google-analytics.com');
        expect(csp).toContain("object-src 'none'");
        expect(csp).toContain("script-src-attr 'none'");
        expect(csp).toContain("frame-ancestors 'self'");
        expect(csp).not.toMatch(/unsafe-eval|localhost|127\.0\.0\.1|10\.0\.2\.2|esparex:/);
    });

    it('does not allow an insecure API origin in production', async () => {
        expect(await policy('http://localhost:5001/api/v1')).not.toContain('localhost');
    });

    it('limits local production-build testing to the selected API port', async () => {
        const csp = await policy('http://127.0.0.1:5001/api/v1', 'local');
        expect(csp).toContain('http://127.0.0.1:5001 ws://127.0.0.1:5001');
        expect(csp).not.toContain('127.0.0.1:*');
    });
});
