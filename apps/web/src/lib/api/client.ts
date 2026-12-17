import axios, { AxiosHeaders } from 'axios';
import { BASE_URL } from './ApiBase';
import { validateApiEnv } from './validateApiEnv';
import logger from "@/lib/logger";
import { API_ROUTES } from "@/lib/api/routes";
import { TraceContext } from "@esparex/shared";
import { ApiTransport } from './ApiTransport';
import { type EsparexRequestConfig } from './RequestPolicy';
import { registerResponseInterceptor } from './ApiResponseInterceptor';

export { type EsparexRequestConfig, isListingDetailRequest, shouldSuppressPopupForApiError, isSendOtpRequest, isAuthMutationRequest } from './RequestPolicy';
/* ======================================================
   API CLIENT
====================================================== */
export class APIClient extends ApiTransport {
    constructor() {
        validateApiEnv();
        super(axios.create({
            baseURL: BASE_URL,
            timeout: 20_000,
            withCredentials: true,
            headers: {
                'Content-Type': 'application/json'
            }
        }));
        this.setupInterceptors();
    }

    /* ======================================================
       INTERCEPTORS
    ====================================================== */

    private setupInterceptors() {

        this.client.interceptors.request.use(async (config) => {
            // ✅ SKIP HEALTH GUARD FOR THE HEALTH CHECK ITSELF OR IF EXPLICITLY SKIPPED
            if (config.url?.endsWith(API_ROUTES.USER.HEALTH) || (config as EsparexRequestConfig).skipHealthCheck) {
                return config;
            }

            if (this.healthCheckPromise) {
                const ok = await this.healthCheckPromise;
                if (!ok) {
                    const error = this.createHealthGateError(config);
                    if (!(config as EsparexRequestConfig).silent) {
                        logger.error("[API ERROR]", error);
                    }
                    return Promise.reject(error);
                }
            }

            if (!this.isBackendHealthy) {
                if (Date.now() - this.healthCheckTimestamp > this.healthCacheMs) {
                    const ok = await this.checkHealth();
                    if (ok) return config;
                }

                const error = this.createHealthGateError(config);
                if (!(config as EsparexRequestConfig).silent) {
                    logger.error("[API ERROR]", error);
                }
                return Promise.reject(error);
            }

            const method = config.method?.toLowerCase();
            const headers = new AxiosHeaders(config.headers);

            // 🆔 TRACE CORRELATION
            headers.set('x-correlation-id', TraceContext.getCorrelationId());
            config.headers = headers;

            // 🔐 FINANCIAL SAFETY (Phase 1 audit P0: F31/F21)
            // Browser-side HMAC removed — NEXT_PUBLIC_* vars ship in the client
            // bundle and are not a security boundary. Server-side auth (protect),
            // CSRF double-submit, velocity limits, and idempotency are the real
            // enforcement for sensitive endpoints. Do not reintroduce client secrets.

            const isCsrfBootstrapRequest = config.url?.endsWith(API_ROUTES.USER.CSRF_TOKEN);
            if (!isCsrfBootstrapRequest && this.isStateChangingMethod(method)) {
                const csrfToken = await this.getCsrfToken();
                if (csrfToken) {
                    const headers = new AxiosHeaders(config.headers);
                    headers.set('x-csrf-token', csrfToken);
                    config.headers = headers;
                } else {
                    logger.warn('[API Client] CSRF token unavailable for state-changing request. If this results in a 403, refresh the page. Endpoint:', config.url);
                }
            }

            // 🛠️ MULTIPART FORM DATA FIX
            // If data is FormData, remove Content-Type to let browser/Axios set boundary correctly
            if (config.data instanceof FormData) {
                const headers = new AxiosHeaders(config.headers);
                headers.delete('Content-Type');
                config.headers = headers;
            }

            return config;
        });

        registerResponseInterceptor(this.client, {
            markHealthy: () => {
                    if (!this.isBackendHealthy) {
                        this.isBackendHealthy = true;
                        this.healthCheckTimestamp = Date.now();
                    }
                },
            refreshToken: () => this.getCsrfToken(true),
            probe: () => this.triggerBackendHealthProbe(),
        });
    }

    /* ======================================================
       HTTP METHODS
    ====================================================== */

    async get<T>(url: string, config?: EsparexRequestConfig): Promise<T> {
        const res = await this.client.get<T>(url, config);
        return res.data;
    }

    async post<T>(url: string, data?: unknown, config?: EsparexRequestConfig): Promise<T> {
        const res = await this.client.post<T>(url, data, config);
        return res.data;
    }

    async put<T>(url: string, data?: unknown, config?: EsparexRequestConfig): Promise<T> {
        const res = await this.client.put<T>(url, data, config);
        return res.data;
    }

    async patch<T>(url: string, data?: unknown, config?: EsparexRequestConfig): Promise<T> {
        const res = await this.client.patch<T>(url, data, config);
        return res.data;
    }

    async delete<T>(url: string, config?: EsparexRequestConfig): Promise<T> {
        const res = await this.client.delete<T>(url, config);
        return res.data;
    }
}

let internalClient: APIClient | null = null;

const getApiClient = () => {
    if (!internalClient) {
        internalClient = new APIClient();
    }
    return internalClient;
};

// Use a proxy to maintain the 'apiClient' signature while deferring instantiation
export const apiClient = new Proxy({} as APIClient, {
    get: (_target, prop, receiver) => {
        const client = getApiClient();
        const value = Reflect.get(client, prop, receiver);
        if (typeof value === 'function') {
            return value.bind(client);
        }
        return value;
    }
});
