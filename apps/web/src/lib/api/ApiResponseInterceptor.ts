import { AxiosInstance, AxiosRequestConfig, AxiosHeaders } from 'axios';
import logger from "@/lib/logger";
import { normalizeError } from './normalizeError';
import { APIError } from './APIError';
import { notify } from '@/lib/feedback';
import { API_ROUTES } from "@/lib/api/routes";
import { type EsparexRequestConfig, isSendOtpRequest, isAuthMutationRequest, shouldSuppressPopupForApiError } from './RequestPolicy';

export function registerResponseInterceptor(client: AxiosInstance, health: {
    markHealthy(): void;
    refreshToken(): Promise<string | null>;
    probe(): void;
}) {
    client.interceptors.response.use(
        (response) => {
            // ✅ Mark backend healthy upon receiving any valid HTTP response
            health.markHealthy();

            const ct = String(response.headers['content-type'] || '');
            const responseType = response.config?.responseType;
            const isPrintableHtml =
                String(response.headers['x-esparex-response-mode'] || '').toLowerCase() === 'html-printable';
            const acceptsDocumentOrText =
                responseType === 'blob' ||
                responseType === 'arraybuffer' ||
                responseType === 'document' ||
                responseType === 'text' ||
                isPrintableHtml;

            if (ct.includes('text/html') && !acceptsDocumentOrText) {
                const error = new APIError({
                        status: response.status || 500,
                        code: 'INVALID_RESPONSE_FORMAT',
                        message: 'Server error',
                        details: {
                            technicalMessage: 'HTML response received',
                            contentType: ct
                        },
                        source: 'backend',
                        responseData: response.data,
                        context: {
                            backendErrorCode: 'INVALID_RESPONSE_FORMAT',
                            backendErrorMessage: 'Server error',
                            endpoint: response.config?.url?.toString()
                        }
                    });
                logger.error("[API ERROR]", error);
                return Promise.reject(error);
            }

            return response;
        },
        async (rawError: unknown) => {
            let normalized = normalizeError(rawError);

            const getResponseMessage = (current: typeof normalized) => {
                const data = current.response?.data;
                if (!data || typeof data !== 'object') return undefined;
                const record = data as Record<string, unknown>;
                const error = record.error;
                const message = record.message;
                if (typeof error === 'string') return error;
                if (typeof message === 'string') return message;
                return undefined;
            };
            const getResponseCode = (current: typeof normalized) => {
                const data = current.response?.data;
                if (!data || typeof data !== 'object') return undefined;
                const record = data as Record<string, unknown>;
                const code = record.code;
                return typeof code === 'string' && code.trim().length > 0 ? code : undefined;
            };

            let responseMessage = getResponseMessage(normalized);
            let responseCode = getResponseCode(normalized);

            const requestConfig = (rawError as { config?: AxiosRequestConfig })?.config as EsparexRequestConfig | undefined;

            const requestUrl = requestConfig?.url?.toString();
            const status = normalized.response?.status;
            const isCsrfError = status === 403 && /csrf/i.test(responseMessage || '');
            const isCsrfEndpoint = requestUrl?.endsWith(API_ROUTES.USER.CSRF_TOKEN);
            const isHealthEndpoint = requestUrl?.endsWith(API_ROUTES.USER.HEALTH);

            if (isCsrfError && requestConfig && !requestConfig._csrfRetry && !isCsrfEndpoint) {
                const csrfToken = await health.refreshToken();
                if (csrfToken) {
                    const retryHeaders = new AxiosHeaders(requestConfig.headers as Record<string, string>);
                    retryHeaders.set('x-csrf-token', csrfToken);

                    const retryConfig: EsparexRequestConfig = {
                        ...requestConfig,
                        headers: retryHeaders,
                        _csrfRetry: true
                    };

                    try {
                        return await client.request(retryConfig);
                    } catch (retryError: unknown) {
                        normalized = normalizeError(retryError);
                        responseMessage = getResponseMessage(normalized);
                        responseCode = getResponseCode(normalized);
                    }
                }
            }

            const statusCode = normalized.response?.status;
            const latestStatus = normalized.response?.status ?? 0;
            const isExpectedBusiness4xx =
                latestStatus >= 400 &&
                latestStatus < 500 &&
                latestStatus !== 429;
            if (
                process.env.NODE_ENV === 'development' &&
                !requestConfig?.silent &&
                !isExpectedBusiness4xx
            ) {
                logger.warn('[API Client] Unexpected API error', {
                    status: latestStatus || 'unknown',
                    message: responseMessage || normalized.message,
                    code: responseCode || 'none',
                });
            }
            const source = normalized.response ? 'backend' : 'network';

            const message =
                source === 'backend'
                    ? (responseMessage || normalized.message)
                    : 'Unable to connect to server.';
            const details =
                source === 'backend'
                    ? normalized.response?.data
                    : { technicalMessage: normalized.message };

            // 🔄 AUTOMATIC RETRY FOR TRANSIENT FAILURES
            const maxRetries = requestConfig?.maxRetries ?? 1;
            const currentRetryCount = requestConfig?._retryCount ?? 0;

            const isSendOtp = isSendOtpRequest(requestUrl);
            const isAuthMutation = isAuthMutationRequest(requestUrl);

            const isTransientError =
                (latestStatus === 0 || // Network error
                latestStatus === 408 || // Timeout
                latestStatus >= 500) && // Server error
                latestStatus !== 429 && // Exclude 429 from auto-retries
                !isSendOtp &&
                !isAuthMutation; // Exclude /auth/send-otp and auth mutations under any circumstance

            const normalizedMessage = normalized.message.toLowerCase();
            const isAbortLikeNetworkError =
                normalizedMessage.includes('abort') ||
                normalizedMessage.includes('cancel');

            // 🚀 TRIGGER HEALTH PROBE IMMEDIATELY IF BACKEND IS DOWN OR NETWORK FAILS
            // This must happen BEFORE the retry delay so that the subsequent retry
            // hits the request interceptor and correctly awaits the health check promise.
            if (!isHealthEndpoint) {
                if (source === 'network' && !isAbortLikeNetworkError) {
                    health.probe();
                } else if (latestStatus === 503 || latestStatus === 502) {
                    health.probe();
                }
            }

            if (isTransientError && requestConfig && currentRetryCount < maxRetries) {
                const delay = Math.pow(2, currentRetryCount) * 1000;
                logger.warn(`[API Client] Transient failure (${latestStatus}). Retrying in ${delay}ms... (Attempt ${currentRetryCount + 1}/${maxRetries})`);

                await new Promise(resolve => setTimeout(resolve, delay));

                const retryConfig: EsparexRequestConfig = {
                    ...requestConfig,
                    _retryCount: currentRetryCount + 1,
                    skipHealthCheck: true
                };
                return client.request(retryConfig);
            }

            const apiError = new APIError({
                    status: statusCode ?? 0,
                    code: source === 'backend' ? responseCode : 'NETWORK_FAILURE',
                    message,
                    details,
                    retryAfter: normalized.retryAfter,
                    source,
                    responseData: normalized.response?.data,
                    context: {
                        backendErrorMessage: responseMessage,
                        backendErrorCode: responseCode,
                        endpoint: requestConfig?.url?.toString(),
                    }
                });

            if (!requestConfig?.silent && !shouldSuppressPopupForApiError(apiError.status, requestConfig)) {
                const expectedBusinessErrors = [
                    'AI_QUOTA_EXHAUSTED',
                    'AI_UNAVAILABLE',
                    'AI_RATE_LIMITED'
                ];

                if (apiError.code && expectedBusinessErrors.includes(apiError.code)) {
                    logger.info(`[API STATE] Expected business condition: ${apiError.code}`, { endpoint: requestConfig?.url });
                } else if (apiError.status === 401) {
                    logger.info(`[API STATE] Unauthenticated session: ${requestConfig?.url}`);
                } else {
                    logger.error("[API ERROR]", apiError);
                    notify.error(apiError);
                }
            }

            return Promise.reject(apiError);
        }
    );
}
