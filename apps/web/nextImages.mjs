import fs from 'fs';
import { createRequire } from 'node:module';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const imageDomainRegistryPath = path.resolve(__dirname, '../../packages/contracts/src/v1/common/constants/image-domain-registry.json');
const imageDomainRegistry = JSON.parse(fs.readFileSync(imageDomainRegistryPath, 'utf8'));
const staticRemotePatterns = Array.isArray(imageDomainRegistry.nextRemotePatterns)
    ? imageDomainRegistry.nextRemotePatterns
    : [];
const s3Region =
    process.env.AWS_REGION ||
    'ap-south-1';
const s3BucketName = process.env.S3_BUCKET_NAME;
const dynamicS3BucketPattern = s3BucketName
    ? [
        {
            protocol: 'https',
            hostname: `${s3BucketName}.s3.${s3Region}.amazonaws.com`,
            port: '',
            pathname: '/**',
        },
    ]
    : [];
const regionalS3RemotePatterns = [
    {
        protocol: 'https',
        hostname: 'esparexdev.s3.ap-south-1.amazonaws.com',
        pathname: '/**',
    },
    {
        protocol: 'https',
        hostname: 'esparexdev.s3.amazonaws.com',
        pathname: '/**',
    },
    {
        protocol: 'https',
        hostname: '*.s3.ap-south-1.amazonaws.com',
        pathname: '/**',
    },
    {
        protocol: 'https',
        hostname: `*.s3.${s3Region}.amazonaws.com`,
        pathname: '/**',
    },
    {
        protocol: 'https',
        hostname: `s3.${s3Region}.amazonaws.com`,
        pathname: '/**',
    },
    {
        protocol: 'https',
        hostname: '*.s3.amazonaws.com',
        pathname: '/**',
    },
    {
        protocol: 'https',
        hostname: 's3.amazonaws.com',
        pathname: '/**',
    },
    {
        protocol: 'https',
        hostname: '*.amazonaws.com',
        pathname: '/**',
    },
];
const dynamicApiRemotePattern = (() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return [];
    try {
        const parsed = new URL(apiUrl);
        return [
            {
                protocol: parsed.protocol.replace(':', ''),
                hostname: parsed.hostname,
                pathname: '/**',
            },
        ];
    } catch {
        return [];
    }
})();

// Keep Next's query-free default. Only the local photo handler validates file queries.
const stageImages = (() => {
    if (process.env.NODE_ENV !== 'development' || !process.env.STAGE_PHOTO_DIR) return {};
    const { STAGE_PHOTO_PREFIX } = createRequire(import.meta.url)('@esparex/shared');
    return {
        localPatterns: [
            { pathname: '**', search: '' },
            { pathname: STAGE_PHOTO_PREFIX.split('?')[0] },
        ],
    };
})();

export const images = {
    ...stageImages,
    remotePatterns: [
        ...regionalS3RemotePatterns,
        ...dynamicS3BucketPattern,
        ...dynamicApiRemotePattern,
        ...staticRemotePatterns,
        {
            protocol: 'https',
            hostname: 'images.unsplash.com',
            pathname: '/**',
        },
        {
            protocol: 'https',
            hostname: 'placehold.co',
            pathname: '/**',
        },
    ],
    formats: ['image/avif', 'image/webp'],
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
};
