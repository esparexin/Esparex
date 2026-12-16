import logger from './logger';
import type { SharpConstructor } from 'sharp';

let cached: SharpConstructor | undefined;

async function getSharp(): Promise<SharpConstructor> {
    if (!cached) {
        cached = (await import('sharp')).default;
    }
    return cached;
}

const MAX_IMAGE_DIMENSION = 1600;

const extensionFromMime = (mimeType: string): string => {
    if (!mimeType || typeof mimeType !== 'string') return 'jpg';
    const normalized = mimeType.toLowerCase();
    if (normalized.includes('mp4')) return 'mp4';
    if (normalized.includes('pdf')) return 'pdf';
    if (normalized.includes('png')) return 'png';
    if (normalized.includes('webp')) return 'webp';
    if (normalized.includes('gif')) return 'gif';
    if (normalized.includes('bmp')) return 'bmp';
    return 'jpg';
};

export const optimizeWithSharp = async (
    fileBuffer: Buffer,
    mimeType: string
): Promise<{ buffer: Buffer; thumbnailBuffer: Buffer; mimeType: string; extension: string }> => {
    try {
        const image = (await getSharp())(fileBuffer);
        const metadata = await image.metadata();

        let pipeline = image;
        if ((metadata.width || 0) > MAX_IMAGE_DIMENSION || (metadata.height || 0) > MAX_IMAGE_DIMENSION) {
            pipeline = pipeline.resize({
                width: MAX_IMAGE_DIMENSION,
                height: MAX_IMAGE_DIMENSION,
                fit: 'inside',
                withoutEnlargement: true
            });
        }

        const optimizedBuffer = await pipeline
            .webp({ quality: 80, effort: 4 })
            .toBuffer();

        const thumbnailBuffer = await (await getSharp())(fileBuffer)
            .resize({
                width: 300,
                height: 300,
                fit: 'cover'
            })
            .webp({ quality: 60, effort: 4 })
            .toBuffer();

        return {
            buffer: optimizedBuffer,
            thumbnailBuffer: thumbnailBuffer,
            mimeType: 'image/webp',
            extension: 'webp'
        };
    } catch (error) {
        logger.warn('Sharp optimization skipped; uploading original image buffer.', error);
        return {
            buffer: fileBuffer,
            thumbnailBuffer: fileBuffer,
            mimeType,
            extension: extensionFromMime(mimeType)
        };
    }
};
