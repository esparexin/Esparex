import { BASE_URL } from "@/lib/api/ApiBase";
import { resolveRuntimeApiOrigin } from "@/lib/api/runtimeApiBase";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { isStagingApiSafe } from "@/lib/api/validateApiEnv";
import { afterEach, describe, expect, it, vi } from "vitest";
import { APIClient, apiClient, isSendOtpRequest, isAuthMutationRequest } from "@/lib/api/client";

describe("APIClient Health Gate Resilience", () => {
    it("keeps authenticated JSON transport defaults on the canonical client", () => {
        class InspectClient extends APIClient {
            get defaults() { return this.client.defaults; }
        }
        const { baseURL, timeout, withCredentials, headers } = new InspectClient().defaults;
        expect(baseURL).toBe(BASE_URL);
        expect(timeout).toBe(20_000);
        expect(withCredentials).toBe(true);
        expect(headers["Content-Type"]).toBe("application/json");
    });

    it("exports APIClient class and singleton apiClient proxy", () => {
        expect(APIClient).toBeDefined();
        expect(apiClient).toBeDefined();
        expect(typeof apiClient.get).toBe("function");
        expect(typeof apiClient.post).toBe("function");
    });

    it("creates an APIClient instance with checkHealth and HTTP methods", () => {
        const client = new APIClient();
        expect(typeof client.checkHealth).toBe("function");
        expect(typeof client.get).toBe("function");
        expect(typeof client.post).toBe("function");
        expect(typeof client.put).toBe("function");
        expect(typeof client.patch).toBe("function");
        expect(typeof client.delete).toBe("function");
        expect(typeof client.getCsrfToken).toBe("function");
    });

    it("identifies send-otp endpoints across all URL formats to prevent transient auto-retries", () => {
        expect(isSendOtpRequest("auth/send-otp")).toBe(true);
        expect(isSendOtpRequest("/auth/send-otp")).toBe(true);
        expect(isSendOtpRequest("/api/v1/auth/send-otp")).toBe(true);
        expect(isSendOtpRequest("https://api.esparex.in/api/v1/auth/send-otp")).toBe(true);
        expect(isSendOtpRequest("https://api.esparex.in/auth/send-otp")).toBe(true);
        expect(isSendOtpRequest("/api/v1/listings")).toBe(false);
        expect(isSendOtpRequest(undefined)).toBe(false);
    });

    it("identifies all auth mutation endpoints to prevent transient auto-retries", () => {
        expect(isAuthMutationRequest("auth/send-otp")).toBe(true);
        expect(isAuthMutationRequest("auth/verify-otp")).toBe(true);
        expect(isAuthMutationRequest("/api/v1/auth/verify-otp")).toBe(true);
        expect(isAuthMutationRequest("https://api.esparex.in/api/v1/auth/verify-otp")).toBe(true);
        expect(isAuthMutationRequest("auth/cancel-otp")).toBe(true);
        expect(isAuthMutationRequest("/api/v1/auth/cancel-otp")).toBe(true);
        expect(isAuthMutationRequest("catalog/categories")).toBe(false);
        expect(isAuthMutationRequest(undefined)).toBe(false);
    });
});

describe("staging API isolation", () => {
    afterEach(() => { vi.unstubAllEnvs(); });

    it.each(["production", "local", "test", "staging"])("blocks production API on test host (%s)", env => {
        vi.stubEnv("NEXT_PUBLIC_APP_ENV", env);
        vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.esparex.in/api/v1");
        vi.stubEnv("NEXT_PUBLIC_PROD_RISK_OVERRIDE", "true");
        vi.stubEnv("SKIP_ENV_VALIDATION", "true");
        const response = proxy(new NextRequest("https://test.esparex.in/"));
        expect(response.status).toBe(503);
        expect(response.headers.get("Cache-Control")).toBe("no-store");
    });

    it("checks the internal rewrite before proxying and permits isolated HTTPS targets", () => {
        vi.stubEnv("NEXT_PUBLIC_APP_ENV", "staging");
        vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.stage.example/api/v1");
        const request = new NextRequest("https://test.esparex.in/api/v1/health");
        vi.stubEnv("BACKEND_INTERNAL_URL", "https://API.ESPAREX.IN.:443");
        expect(proxy(request).status).toBe(503);
        vi.stubEnv("BACKEND_INTERNAL_URL", "https://api.stage.example");
        expect(proxy(request).status).toBe(200);
    });

    it.each(["", "/api/v1", "http://api.stage.example/api/v1", "https://esparex.in/api/v1",
        "https://esparex-backend.onrender.com", "https://test.example@api.esparex.in"])(
        "rejects unsafe or ambiguous staging destinations (%s)", api => {
            vi.stubEnv("NEXT_PUBLIC_APP_ENV", "staging");
            vi.stubEnv("NEXT_PUBLIC_API_URL", api);
            expect(isStagingApiSafe("TEST.ESPAREX.IN:443")).toBe(false);
        });

    it("does not fall back to a local chat socket after staging validation fails", () => {
        vi.stubEnv("NEXT_PUBLIC_APP_ENV", "staging");
        vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.esparex.in/api/v1");
        vi.stubGlobal("window", { location: { hostname: "test.esparex.in" } });
        try {
            expect(resolveRuntimeApiOrigin).toThrow("Invalid staging API configuration");
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it("preserves local and production access", () => {
        vi.stubEnv("NEXT_PUBLIC_APP_ENV", "local");
        expect(isStagingApiSafe("localhost:3000")).toBe(true);
        vi.stubEnv("NEXT_PUBLIC_APP_ENV", "production");
        expect(isStagingApiSafe("esparex.in")).toBe(true);
    });
});

it("shares simultaneous checks and backs off automatic probes without blocking manual recovery", async () => {
    const adapter = vi.fn(async () => ({ status: 200, statusText: "OK", headers: {}, config: {}, data: { success: false } }));
    class ProbeClient extends APIClient {
        constructor() {
            super();
            this.client.defaults.adapter = async config => ({ ...await adapter(), config });
        }
        probe() { this.triggerBackendHealthProbe(); }
    }
    const client = new ProbeClient();
    expect(await Promise.all([client.checkHealth(), client.checkHealth()])).toEqual([false, false]);
    client.probe();
    await Promise.resolve();
    expect(adapter).toHaveBeenCalledTimes(1);
    adapter.mockResolvedValueOnce({ status: 200, statusText: "OK", headers: {}, config: {}, data: { success: true } });
    expect(await client.checkHealth()).toBe(true);
    expect(adapter).toHaveBeenCalledTimes(2);
});
