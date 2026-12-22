import dns from 'node:dns';
import { images } from './nextImages.mjs';
import { redirects } from './nextRedirects.mjs';

// Force Node.js to prioritize IPv4 addresses over NAT64 IPv6 synthesis (64:ff9b::)
// to prevent Next.js image proxy from rejecting AWS S3 upstream IP addresses as private.
dns.setDefaultResultOrder('ipv4first');

// The real backend origin used for server-side proxy rewrites.
// Must be the Render service URL (not the api.esparex.in custom domain) so that
// Next.js server-to-server requests bypass Render's routing overhead.
// Browser never calls this URL directly — it always calls esparex.in/api/v1.
const BACKEND_INTERNAL_URL =
    process.env.BACKEND_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'https://esparex-backend.onrender.com';

const development = process.env.NODE_ENV === 'development';
const dynamicApiConnectSources = (() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return [];
    try {
        const parsed = new URL(apiUrl);
        const local = (development || process.env.NEXT_PUBLIC_APP_ENV === 'local') &&
            ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
        if (parsed.username || parsed.password || (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:'))) return [];
        return [parsed.origin, `${parsed.protocol === 'https:' ? 'wss' : 'ws'}://${parsed.host}`];
    } catch {
        return [];
    }
})();

const connectSrc = [
    "'self'",
    ...(development ? [
        'http://10.0.2.2:*',
        'http://localhost:*',
        'http://127.0.0.1:*',
        'ws://localhost:*',
        'ws://127.0.0.1:*',
    ] : []),
    'https://maps.googleapis.com',
    'https://maps.gstatic.com',
    'https://nominatim.openstreetmap.org',
    'https://images.unsplash.com',
    'https://ipapi.co',
    'https://ipinfo.io',
    'https://*.s3.ap-south-1.amazonaws.com',
    'https://s3.ap-south-1.amazonaws.com',
    'https://esparexdev.s3.ap-south-1.amazonaws.com', // Explicitly add known bucket
    'https://vercel.live',
    'wss://vercel.live',
    'https://*.vercel.live',
    'wss://*.vercel.live',
    'https://api.razorpay.com',
    'https://lumberjack.razorpay.com',
    'https://*.razorpay.com',
    'https://www.googletagmanager.com',
    'https://www.google-analytics.com',
    'https://*.google-analytics.com',
    'https://*.analytics.google.com',
    ...dynamicApiConnectSources,
].join(' ');

const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    ...(development ? ["'unsafe-eval'", 'http://localhost:*'] : []),
    'https://maps.googleapis.com',
    'https://maps.gstatic.com',
    'https://vercel.live',
    'https://*.vercel.live',
    'https://checkout.razorpay.com',
    'https://*.razorpay.com',
    'https://www.googletagmanager.com',
].join(' ');

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    compress: true,
    poweredByHeader: false,
    experimental: {
        optimizePackageImports: [
            'lucide-react',
            'recharts',
            'socket.io-client',
            '@radix-ui/react-accordion',
            '@radix-ui/react-alert-dialog',
            '@radix-ui/react-dialog',
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-popover',
            '@radix-ui/react-select',
            '@radix-ui/react-tabs',
            '@radix-ui/react-tooltip',
        ],
    },
    images,

    async headers() {
        return [
            {
                source: '/((?!sitemap\\.xml|robots\\.txt|.*\\.png|.*\\.jpg|.*\\.ico).*)',
                headers: [
                    { key: 'X-DNS-Prefetch-Control', value: 'on' },
                    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'Referrer-Policy', value: 'origin-when-cross-origin' },

                    {
                        key: 'Content-Security-Policy',
                        value: [
                            "default-src 'self'",
                            `script-src ${scriptSrc}`,
                            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
                            `img-src 'self' data: blob: https:${development ? ' http://localhost:*' : ''}`,
                            "font-src 'self' data: https://fonts.gstatic.com https://vercel.live https://assets.vercel.com",
                            "object-src 'none'",
                            "script-src-attr 'none'",
                            "worker-src 'self' blob:",

                            `connect-src ${connectSrc}`,

                            "frame-ancestors 'self'",
                            "frame-src 'self' https://www.openstreetmap.org https://vercel.live https://*.vercel.live https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com https://www.googletagmanager.com",
                            "base-uri 'self'",
                            "form-action 'self'"
                        ].join('; ')
                    }
                ]
            },
            {
                source: '/sw.js',
                headers: [
                    { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
                    { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
                    { key: 'Pragma', value: 'no-cache' },
                    { key: 'Expires', value: '0' },
                ]
            },
            {
                source: '/sitemap.xml',
                headers: [
                    { key: 'Content-Type', value: 'application/xml' },
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400' }
                ]
            },
            {
                source: '/robots.txt',
                headers: [
                    { key: 'Content-Type', value: 'text/plain' },
                    { key: 'Cache-Control', value: 'public, max-age=86400, s-maxage=86400' }
                ]
            },
            {
                source: '/sw.js',
                headers: [
                    { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
                    { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
                    { key: 'Pragma', value: 'no-cache' },
                    { key: 'Expires', value: '0' }
                ]
            },
            {
                source: '/manifest.json',
                headers: [
                    { key: 'Content-Type', value: 'application/manifest+json; charset=utf-8' },
                    { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
                    { key: 'Pragma', value: 'no-cache' },
                    { key: 'Expires', value: '0' }
                ]
            }
        ];
    },

    devIndicators: {
        buildActivity: false,
    },

    redirects,

    /**
     * API Proxy Rewrites — fixes Safari/iOS cross-site cookie blocking
     *
     * Problem: Safari ITP blocks cookies when the browser calls a different
     * origin (e.g. esparex-backend.onrender.com or api.esparex.in) from
     * esparex.in. The CSRF token cookie is silently dropped, causing a 403
     * which the client surfaces as "connecting to server".
     *
     * Solution: All /api/v1/* requests are proxied server-side by Next.js.
     * The browser only ever talks to https://esparex.in — same origin.
     * No cross-site request = no ITP restriction = cookies flow freely.
     *
     * To activate: set NEXT_PUBLIC_API_URL=https://esparex.in/api/v1
     * in the frontend Render/Vercel environment variables.
     */
    async rewrites() {
        // Strip trailing slash and /api/v1 suffix so we can forward cleanly.
        const backendOrigin = BACKEND_INTERNAL_URL
            .replace(/\/api\/v1\/?$/, '')
            .replace(/\/$/, '');

        return [
            {
                source: '/api/v1/:path*',
                destination: `${backendOrigin}/api/v1/:path*`,
            },
        ];
    },
};

export default nextConfig;
