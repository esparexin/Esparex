import axios, { type AxiosInstance } from 'axios';
import { AVAILABILITY_MEDIA_TYPE, availabilitySchema } from '@esparex/contracts';
import logger from "@/lib/logger";
import { normalizeError } from './normalizeError';
import { APIError } from './APIError';
import { API_ROUTES } from "@/lib/api/routes";
import { BASE_URL } from './ApiBase';
import { type EsparexRequestConfig } from './RequestPolicy';

export class ApiTransport {
    private readonly probeTimeoutMs = 5_000;
    protected isBackendHealthy = true;
    protected healthCheckPromise: Promise<boolean> | null = null;
    protected healthCheckTimestamp = 0;
    private csrfToken: string | null = null;
    private csrfTokenPromise: Promise<string | null> | null = null;
    protected get healthCacheMs(): number {
        return process.env.NODE_ENV === 'development' ? 2_000 : 10_000;
    }

    protected constructor(protected readonly client: AxiosInstance) {}

    protected isStateChangingMethod(method?: string): boolean {
        if (!method) return false;
        const normalized = method.toLowerCase();
        return ['post', 'put', 'patch', 'delete'].includes(normalized);
    }

    public async getCsrfToken(forceRefresh = false): Promise<string | null> {
        if (this.csrfTokenPromise) {
            return this.csrfTokenPromise;
        }

        if (!forceRefresh && this.csrfToken) return this.csrfToken;

        this.csrfTokenPromise = axios
            .get<{ csrfToken?: unknown }>(`${BASE_URL}${API_ROUTES.USER.CSRF_TOKEN}`, {
                withCredentials: true,
                timeout: this.probeTimeoutMs
            })
            .then((response) => {
                const token = response.data?.csrfToken;
                if (typeof token === 'string' && token.length > 0) {
                    this.csrfToken = token;
                    return token;
                }
                this.csrfToken = null;
                return null;
            })
            .catch((error: unknown) => {
                this.csrfToken = null;
                if (process.env.NODE_ENV === 'development') {
                    const normalized = normalizeError(error);
                    logger.warn('[API Client] CSRF bootstrap failed:', normalized.message);
                }
                return null;
            })
            .finally(() => {
                this.csrfTokenPromise = null;
            });

        return this.csrfTokenPromise;
    }

    protected createHealthGateError(config?: Pick<EsparexRequestConfig, 'url'>): APIError {
        return new APIError({
            status: 503,
            code: 'BACKEND_UNAVAILABLE',
            message: 'Backend service unavailable.',
            details: { technicalMessage: 'Health check failed' },
            source: 'health-gate',
            context: {
                backendErrorCode: 'BACKEND_UNAVAILABLE',
                backendErrorMessage: 'Backend service unavailable.',
                endpoint: config?.url?.toString(),
            }
        });
    }

    protected get recentlyFailed(): boolean {
        return !this.isBackendHealthy && Date.now() - this.healthCheckTimestamp < this.healthCacheMs;
    }

    protected triggerBackendHealthProbe(): void {
        if (this.healthCheckPromise || this.recentlyFailed) {
            return;
        }

        void this.checkHealth();
    }

    /* ======================================================
       HEALTH CHECK
    ====================================================== */

    public async checkHealth(): Promise<boolean> {
        if (this.healthCheckPromise) return this.healthCheckPromise;

        const promise = this.client
            .get(API_ROUTES.USER.HEALTH, {
                timeout: this.probeTimeoutMs,
                skipHealthCheck: true,
                maxRetries: 0,
                headers: { Accept: AVAILABILITY_MEDIA_TYPE },
                silent: true // 🤫 Silence expected network errors
            } as EsparexRequestConfig)
            .then((res) => {
                 const ok = res.status === 200 && availabilitySchema.parse(res.data).success;
                 this.isBackendHealthy = ok;
                 this.healthCheckTimestamp = Date.now();
                 return ok;
             })
            .catch((err) => {
                logger.warn('[Health Check Failed]', err.message || err);
                this.isBackendHealthy = false;
                this.healthCheckTimestamp = Date.now();
                return false;
            });

        // Store promise for deduplication
        this.healthCheckPromise = promise;

        try {
            return await promise;
        } finally {
            // Clear reference when settled
            this.healthCheckPromise = null;
        }
    }
}
