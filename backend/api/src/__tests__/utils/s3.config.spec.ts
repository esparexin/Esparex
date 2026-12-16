jest.mock('@esparex/core/config/env', () => ({
    env: {
        NODE_ENV: 'test',
        AWS_REGION: 'ap-south-1',
        STAGE_PHOTO_DIR: '/example/stage/photos',
        S3_BUCKET_NAME: '',
    }
}));

import { STAGE_PHOTO_PREFIX } from '@esparex/shared';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { processImages, processSingleImage, env, isValidPersistedImageUrl, uploadToS3 } from '@esparex/core';

describe('S3 bucket environment resolution', () => {
    it('rejects uploads when S3_BUCKET_NAME is missing', async () => {
        await expect(
            uploadToS3(Buffer.from('abc'), 'ads/test.webp', 'image/webp')
        ).rejects.toThrow('S3_BUCKET_NAME environment variable is not defined');
    });
});

describe('isolated stage photos', () => {
    const name = '34718ba1-52e1-45fe-ba6c-891412f387bd.webp';
    const url = STAGE_PHOTO_PREFIX + name;
    afterEach(() => { jest.restoreAllMocks(); });

    it('persists both WebPs and reuses their URLs during listing submission', async () => {
        const dir = await mkdtemp(join(tmpdir(), 'photo-test-'));
        try {
            jest.replaceProperty(env, 'NODE_ENV', 'development');
            jest.replaceProperty(env, 'STAGE_PHOTO_DIR', dir);
            const png = await sharp({ create: { width: 640, height: 400, channels: 3, background: 'white' } }).png().toBuffer();
            const photo = await processSingleImage(png, 'ads', 'image/png');
            const [saved] = await processImages([photo.url], 'ads');
            expect(saved).toMatchObject({ url: photo.url, thumbnailUrl: photo.thumbnailUrl });
            for (const [src, width] of [[photo.url, 640], [photo.thumbnailUrl, 300]] as const) {
                const bytes = await readFile(join(dir, src.slice(STAGE_PHOTO_PREFIX.length)));
                expect(await sharp(bytes).metadata()).toMatchObject({ format: 'webp', width });
            }
            await expect(processSingleImage(Buffer.from('invalid'), 'ads', 'image/webp'))
                .rejects.toMatchObject({ statusCode: 400 });
            await expect(processImages([url], 'ads')).rejects.toThrow('Stage photo processing failed');
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    });

    it.each([
        ['production', '', false],
        ['test', '', false],
        ['development', 'configured', false],
        ['development', '', true],
    ] as const)('checks %s with bucket "%s"', (mode, bucket, allowed) => {
        jest.replaceProperty(env, 'NODE_ENV', mode);
        jest.replaceProperty(env, 'S3_BUCKET_NAME', bucket);
        expect(isValidPersistedImageUrl(url)).toBe(allowed);
        expect(isValidPersistedImageUrl(STAGE_PHOTO_PREFIX + 'thumb-' + name)).toBe(allowed);
        expect(isValidPersistedImageUrl(STAGE_PHOTO_PREFIX + '../' + name)).toBe(false);
        expect(isValidPersistedImageUrl(url + '.js')).toBe(false);
    });
});
