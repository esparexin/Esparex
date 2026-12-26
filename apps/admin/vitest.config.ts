import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const resolve = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
    test: {
        setupFiles: [resolve("../../packages/ui/src/__tests__/nextFont.ts")],
        globals: true,
        server: { deps: { inline: ["react-hook-form", "@radix-ui/react-label", "@radix-ui/react-primitive"] } },
        environment: "node",
        include: ["src/__tests__/**/*.{test,spec}.{ts,tsx}"],
        exclude: ["tests/**", "playwright-report/**", "test-results/**"],
    },
    resolve: {
        dedupe: ["react", "react-dom"],
        alias: {
            "@": resolve("./src"),
            "@esparex/shared": resolve("../../shared/src"),
            "@esparex/contracts": resolve("../../packages/contracts/src"),
            "@esparex/ui": resolve("../../packages/ui/src"),
            "@esparex/design-tokens": resolve("../../packages/design-tokens/src"),
        },
    },
});
