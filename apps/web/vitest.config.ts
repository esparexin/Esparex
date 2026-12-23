import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import ui from '../../packages/ui/package.json' with { type: 'json' };

const resolve = (p: string) => fileURLToPath(new URL(p, import.meta.url));

const optimizer = {
    enabled: true,
    include: [
        'react/jsx-runtime', 'react-hook-form', '@tanstack/react-query', 'next/image', 'next/link', 'lucide-react',
        ...Object.keys(ui.dependencies).filter(name => name.startsWith('@radix-ui/')),
    ],
};

export default defineConfig({
    test: {
        setupFiles: [resolve("../../packages/ui/src/__tests__/nextFont.ts")],
        // Bundle browser and SSR dependencies with web React instead of picking up Expo's hoisted React.
        deps: { optimizer: { ssr: optimizer, client: optimizer } },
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
