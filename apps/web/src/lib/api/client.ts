import axios, { AxiosHeaders, CanceledError } from 'axios';
import { BASE_URL } from './ApiBase';
import { validateApiEnv } from './validateApiEnv';
import logger from "@/lib/logger";
import { API_ROUTES } from "@/lib/api/routes";
import { TraceContext } from "@esparex/shared";
import { ApiTransport } from './ApiTransport';
import { isDiscoveryRead, waitForRequest, type EsparexRequestConfig } from './RequestPolicy';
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
            const request: EsparexRequestConfig = config;
            if (config.signal?.aborted) throw new CanceledError();
            if (config.method === 'get' && config.url === API_ROUTES.USER.HEALTH) return config;

            const gated = !request.skipHealthCheck && !isDiscoveryRead(request);
            let readiness = gated ? this.healthCheckPromise : null;
            if (gated && !readiness && !this.isBackendHealthy) {
                if (this.recentlyFailed) throw this.createHealthGateError(config);
                readiness = this.checkHealth();
            }

            // Start a single shared bootstrap only on mutation demand. Dispatch still requires readiness.
            const mutation = this.isStateChangingMethod(config.method);
            const [ready, token] = await waitForRequest(Promise.all([
                readiness ?? true,
                mutation ? this.getCsrfToken() : undefined,
            ]), config.signal);
            if (!ready) throw this.createHealthGateError(config);

            const headers = new AxiosHeaders(config.headers);
            headers.set('x-correlation-id', TraceContext.getCorrelationId());
            if (token) headers.set('x-csrf-token', token);
            else if (mutation) logger.warn('[API Client] CSRF bootstrap unavailable');
            config.headers = headers;

            // 🛠️ MULTIPART FORM DATA FIX
            // If data is FormData, remove Content-Type to let browser/Axios set boundary correctly
            if (config.data instanceof FormData) {
                headers.delete('Content-Type');
            }

            return config;
        });

        registerResponseInterceptor(this.client, {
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
