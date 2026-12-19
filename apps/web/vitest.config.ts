import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const resolve = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
    test: {
        // Bundle SSR dependencies with web React instead of picking up Expo's hoisted React.
        deps: { optimizer: { ssr: { enabled: true, include: ['next/image', 'next/link', 'lucide-react'] } } },
        globals: true,
        environment: 'node',
        include: ['src/__tests__/**/*.{test,spec}.{ts,tsx}'],
        exclude: ['tests/**', 'playwright-report/**', 'test-results/**'],
    },
    resolve: {
        dedupe: ['react', 'react-dom'],
        alias: {
            '@': resolve('./src'),
            '@esparex/shared': resolve('../../shared/src'),
        },
    },
});
