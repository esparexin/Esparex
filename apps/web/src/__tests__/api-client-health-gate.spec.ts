import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { AVAILABILITY_MEDIA_TYPE } from "@esparex/contracts";
import { API_ROUTES } from "@/lib/api/routes";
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

describe("availability and request sequencing", () => {
    const routes = API_ROUTES.USER;
    class TestClient extends APIClient {
        readonly calls: InternalAxiosRequestConfig[] = [];
        health: Promise<unknown> = Promise.resolve({ success: true, readiness: "ready" });
        statuses: number[] = [];
        constructor() {
            super();
            this.client.defaults.adapter = async config => {
                this.calls.push(config);
                const probe = config.url === routes.HEALTH;
                const data = probe ? await this.health : { success: true };
                const status = probe ? 200 : this.statuses.shift() ?? 200;
                const response = { config, data, status, statusText: "", headers: {} };
                if (status === 403) response.data = { error: "CSRF token invalid" };
                if (status >= 400) throw new AxiosError("failed", undefined, config, {}, response);
                return response;
            };
        }
        expire() { this.healthCheckTimestamp -= this.healthCacheMs + 1; }
    }

    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it("overlaps one bootstrap with readiness and keeps private reads and writes gated", async () => {
        const client = new TestClient();
        const csrf = vi.spyOn(axios, "get").mockResolvedValue({ data: { csrfToken: "first" } });
        let release!: () => void;
        client.health = new Promise(resolve => { release = () => resolve({ success: true }); });
        const ready = client.checkHealth();
        const cancel = new AbortController();
        const discarded = client.post(routes.USERS_SAVED_ADS, {}, { signal: cancel.signal });
        const post = client.post(routes.USERS_SAVED_ADS);
        const privateRead = client.get(routes.MY_LISTINGS);
        await client.get(routes.HOME_FEED + "?limit=1");
        expect(client.calls.map(c => c.url)).toEqual([routes.HEALTH, routes.HOME_FEED + "?limit=1"]);
        expect(client.calls[0]?.headers.get("Accept")).toBe(AVAILABILITY_MEDIA_TYPE);
        expect(csrf).toHaveBeenCalledTimes(1);
        cancel.abort();
        await expect(discarded).rejects.toMatchObject({ code: "ERR_CANCELED" });
        release();
        await Promise.all([ready, post, privateRead]);
        expect(client.calls).toHaveLength(4);
        expect(client.calls.find(c => c.method === "post")?.headers.get("x-csrf-token")).toBe("first");
    });

    it.each(["unavailable", "degraded"])("keeps %s backoff through public reads and recovers with CSRF", async readiness => {
        const client = new TestClient();
        client.health = Promise.resolve({ success: false, readiness });
        expect(await client.checkHealth()).toBe(false);
        await client.get(routes.CATEGORIES);
        await expect(client.post(routes.USERS_SAVED_ADS)).rejects.toMatchObject({ source: "health-gate" });
        client.expire();
        client.health = Promise.resolve({ success: true });
        vi.spyOn(axios, "get").mockResolvedValue({ data: { csrfToken: "recovered" } });
        await Promise.all([client.post(routes.USERS_SAVED_ADS), client.get(routes.USERS_ME)]);
        expect(client.calls.filter(c => c.url === routes.HEALTH)).toHaveLength(2);
        const headers = client.calls.find(c => c.method === "post")?.headers;
        expect(headers?.get("x-csrf-token")).toBe("recovered");
        expect(headers?.has("x-correlation-id")).toBe(true);
    });

    it("rejects pending writes on outage and never retries rate-limited reads", async () => {
        const client = new TestClient();
        client.health = Promise.resolve({ success: false });
        vi.spyOn(axios, "get").mockResolvedValue({ data: { csrfToken: "pending" } });
        const ready = client.checkHealth();
        await expect(client.post(routes.USERS_SAVED_ADS)).rejects.toMatchObject({ source: "health-gate" });
        expect(await ready).toBe(false);
        client.statuses = [429];
        await expect(client.get(routes.CATEGORIES, { silent: true })).rejects.toMatchObject({ status: 429 });
        expect(client.calls.map(c => c.url)).toEqual([routes.HEALTH, routes.CATEGORIES]);
    });

    it("never replays a failed write after a single CSRF refresh", async () => {
        const client = new TestClient();
        client.statuses = [403, 500];
        vi.spyOn(axios, "get").mockResolvedValueOnce({ data: { csrfToken: "old" } })
            .mockResolvedValueOnce({ data: { csrfToken: "new" } });
        await expect(client.post(routes.USERS_SAVED_ADS, {}, { silent: true })).rejects.toMatchObject({ status: 500 });
        expect(client.calls.map(c => c.headers.get("x-csrf-token"))).toEqual(["old", "new"]);
    });

    it("cancels read backoff without a retry or an outage probe", async () => {
        vi.useFakeTimers();
        const client = new TestClient();
        const controller = new AbortController();
        client.statuses = [500];
        const result = client.get(routes.LISTINGS, { signal: controller.signal });
        await vi.advanceTimersByTimeAsync(0);
        controller.abort();
        await expect(result).rejects.toMatchObject({ code: "ERR_CANCELED" });
        await vi.runAllTimersAsync();
        expect(client.calls).toHaveLength(1);
    });

    it("bounds transient read retries and rejects malformed readiness", async () => {
        vi.useFakeTimers();
        const client = new TestClient();
        client.statuses = [500, 500];
        const rejected = expect(client.get(routes.LISTINGS, { silent: true })).rejects.toMatchObject({ status: 500 });
        await vi.runAllTimersAsync();
        await rejected;
        expect(client.calls).toHaveLength(2);
        client.health = Promise.resolve({ success: true, status: "degraded" });
        expect(await client.checkHealth()).toBe(false);
        client.health = Promise.resolve({ success: true, readiness: null });
        expect(await client.checkHealth()).toBe(false);
    });
});
