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
