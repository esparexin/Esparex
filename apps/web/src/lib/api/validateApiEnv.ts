// src/lib/api/validateApiEnv.ts

let validated = false;

function inferExpectedProductionApiHost(rawAppUrl: string): string | null {
    try {
        const hostname = new URL(rawAppUrl).hostname.toLowerCase();
        const normalizedAppHost = hostname.replace(/^www\./, '');

        if (normalizedAppHost.startsWith('api.')) {
            return normalizedAppHost;
        }

        if (normalizedAppHost.startsWith('app.')) {
            return `api.${normalizedAppHost.slice(4)}`;
        }

        return `api.${normalizedAppHost}`;
    } catch {
        return null;
    }
}

const stagingHost = "test.esparex.in";
const productionHosts = new Set(["esparex.in", "www.esparex.in", "api.esparex.in",
    "esparex-backend.onrender.com", "esparex-api.onrender.com"]);

function isNonProductionTarget(value: string | undefined): boolean {
    if (!value) return false;
    try {
        const target = new URL(value);
        return target.protocol === "https:" && !target.username && !target.password &&
            !productionHosts.has(target.hostname.replace(/\.+$/, ""));
    } catch {
        return false;
    }
}

export function isStagingApiSafe(host: string, internalUrl?: string): boolean {
    const hostname = host.toLowerCase().replace(/:\d+$/, "").replace(/\.+$/, "");
    const env = process.env.NEXT_PUBLIC_APP_ENV;
    const onTestHost = hostname === stagingHost;
    if (!onTestHost && env !== "staging") return true;
    if (onTestHost && env !== "staging" && env !== "test") return false;

    const api = process.env.NEXT_PUBLIC_API_URL;
    return isNonProductionTarget(api) &&
        (internalUrl === undefined || isNonProductionTarget(internalUrl));
}

export function validateApiEnv() {
    if (typeof window !== "undefined" && !isStagingApiSafe(window.location.hostname)) {
        throw new Error("[ESPAREX CONFIG ERROR] Invalid staging API configuration");
    }
    // Prevent multiple executions (HMR / re-imports)
    if (validated) return;
    validated = true;

    // Runtime safety
    if (typeof process === "undefined") return;
    if (process.env.SKIP_ENV_VALIDATION === "true") return;

    const url = process.env.NEXT_PUBLIC_API_URL?.trim();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
    const nodeEnv = process.env.NODE_ENV;
    const appEnv = process.env.NEXT_PUBLIC_APP_ENV || 'local';
    const riskOverride = process.env.NEXT_PUBLIC_PROD_RISK_OVERRIDE === 'true';

    if (nodeEnv === "test" && !url) {
        return;
    }

    if (!url) {
        throw new Error(
            "[ESPAREX CONFIG ERROR] NEXT_PUBLIC_API_URL is missing"
        );
    }

    const isRelativeApiPath = url.startsWith('/');
    const isAbsoluteHttpUrl = /^https?:\/\//.test(url);

    if (!isRelativeApiPath && !isAbsoluteHttpUrl) {
        throw new Error(
            `[ESPAREX CONFIG ERROR] API URL must be either an absolute http(s) URL or a relative /api path: ${url}`
        );
    }

    // Must include API base
    if (!url.includes("/api")) {
        throw new Error(
            `[ESPAREX CONFIG ERROR] NEXT_PUBLIC_API_URL must include /api (example: https://api.esparex.in/api/v1): ${url}`
        );
    }

    // 🛡️ ARCHITECTURAL BOOT GUARD — PRODUCTION GATING
    if (appEnv === 'production') {
        const hasRedRisks = !isRelativeApiPath && (url.includes("localhost") || url.includes("127.0.0.1"));

        if (hasRedRisks && !riskOverride) {
            throw new Error(
                `❌ [PRODUCTION BOOT BLOCKED] Unresolved security governance risks detected.\n` +
                `The production environment cannot run while known RED risks exist (e.g. localhost API URL: ${url}).\n` +
                `If this is intentional, set NEXT_PUBLIC_PROD_RISK_OVERRIDE=true.`
            );
        }

        if (appUrl && !riskOverride && isAbsoluteHttpUrl) {
            try {
                const apiHost = new URL(url).hostname.toLowerCase();
                const expectedApiHost = inferExpectedProductionApiHost(appUrl);

                if (expectedApiHost && apiHost !== expectedApiHost) {
                    throw new Error(
                        `[ESPAREX CONFIG ERROR] NEXT_PUBLIC_API_URL must target ${expectedApiHost} for NEXT_PUBLIC_APP_URL=${appUrl}, received ${url}`
                    );
                }
            } catch (error) {
                if (error instanceof Error) {
                    throw error;
                }
            }
        }
    }

    // Development rules
    if (nodeEnv === "development" && isAbsoluteHttpUrl) {
        if (
            url.includes("prod") ||
            (url.includes("vercel.app") && !url.includes("preview"))
        ) {
            throw new Error(
                `[ESPAREX CONFIG ERROR] Development build is pointing to PRODUCTION API: ${url}`
            );
        }
    }

    // Legacy standard check (Node-specific)
    if (nodeEnv === "production" && appEnv === "production" && isAbsoluteHttpUrl && !url.includes("esparex.in") && !riskOverride) {
        // This serves as a secondary check if APP_ENV isn't set but we are in a production build
        if (url.includes("localhost") || url.includes("127.0.0.1")) {
            throw new Error(`[ESPAREX CONFIG ERROR] Production build cannot use localhost API: ${url}`);
        }
    }
}
