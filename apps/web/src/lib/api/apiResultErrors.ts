import { isAPIError, type APIError } from "@/lib/api/APIError";
import { EsparexError, ErrorCategory, ErrorCode, ErrorSeverity } from "@/lib/errorHandler";

export interface ApiResult<T> {
  data: T | null;
  error: EsparexError | null;
  statusCode?: number;
}

function getApiErrorStatus(error: APIError): number {
  return error.status || error.response?.status || error.context?.statusCode || 0;
}

function getApiErrorCode(error: APIError, statusCode: number): ErrorCode {
  if (error.source === "network" || error.source === "health-gate") {
    if (statusCode === 408) return ErrorCode.NETWORK_TIMEOUT;
    if (statusCode === 429) return ErrorCode.NETWORK_RATE_LIMIT;
    if (statusCode === 404) return ErrorCode.NETWORK_NOT_FOUND;
    return ErrorCode.NETWORK_SERVER_ERROR;
  }

  if (statusCode === 401) return ErrorCode.AUTH_SESSION_EXPIRED;
  if (statusCode === 403) return ErrorCode.PERMISSION_DENIED;
  if (statusCode === 404) return ErrorCode.DATA_NOT_FOUND;
  if (statusCode === 429) return ErrorCode.NETWORK_RATE_LIMIT;
  if (statusCode >= 500) return ErrorCode.NETWORK_SERVER_ERROR;

  return ErrorCode.UNKNOWN_ERROR;
}

function getApiErrorCategory(error: APIError, statusCode: number): ErrorCategory {
  if (error.source === "network" || error.source === "health-gate") {
    return ErrorCategory.NETWORK;
  }

  if (statusCode === 401) return ErrorCategory.AUTHENTICATION;
  if (statusCode === 403) return ErrorCategory.PERMISSION;
  if (statusCode === 404) return ErrorCategory.DATA_LOAD;
  if (statusCode >= 500) return ErrorCategory.SYSTEM;

  return ErrorCategory.BUSINESS_LOGIC;
}

function getApiErrorSeverity(error: APIError, statusCode: number): ErrorSeverity {
  if (error.source === "health-gate") return ErrorSeverity.MEDIUM;
  if (error.source === "network") {
    return statusCode === 0 || statusCode === 408 ? ErrorSeverity.LOW : ErrorSeverity.MEDIUM;
  }

  if (statusCode >= 500) return ErrorSeverity.HIGH;
  if (statusCode === 401 || statusCode === 403 || statusCode === 429) return ErrorSeverity.MEDIUM;
  return ErrorSeverity.LOW;
}

function isApiErrorRetryable(error: APIError, statusCode: number): boolean {
  return error.source === "network" || error.source === "health-gate" || statusCode === 408 || statusCode === 429 || statusCode >= 500;
}

function isExpectedApiError(error: APIError, statusCode: number): boolean {
  if (error.source === "health-gate") return true;
  if (error.source === "network" && statusCode === 0) return true;
  return statusCode > 0 && statusCode < 500 && statusCode !== 408;
}

function toEsparexApiError(error: APIError): EsparexError {
  const statusCode = getApiErrorStatus(error);
  const endpoint = error.context?.endpoint;
  const backendErrorCode = error.context?.backendErrorCode ?? error.code;
  const backendErrorMessage = error.context?.backendErrorMessage ?? error.message;
  const retryAfter = error.retryAfter ?? error.context?.retryAfter;

  return new EsparexError({
    code: getApiErrorCode(error, statusCode),
    category: getApiErrorCategory(error, statusCode),
    severity: getApiErrorSeverity(error, statusCode),
    userMessage: error.userMessage || error.message,
    technicalMessage: [
      `API ${error.source} error`,
      endpoint ? `at ${endpoint}` : null,
      statusCode ? `(status ${statusCode})` : "(status 0)",
      backendErrorCode ? `[${backendErrorCode}]` : null,
      error.message,
    ].filter(Boolean).join(" "),
    context: {
      statusCode,
      source: error.source,
      endpoint,
      retryAfter,
      backendErrorCode,
      backendErrorMessage,
      details: error.details,
    },
    recoverable: true,
    retryable: isApiErrorRetryable(error, statusCode),
    isExpected: isExpectedApiError(error, statusCode),
  });
}

const fallbackError = (error: unknown): EsparexError => {
  if (error instanceof EsparexError) return error;
  if (isAPIError(error)) return toEsparexApiError(error);
  const message = error instanceof Error ? error.message : "Unexpected API error";
  return new EsparexError({
    code: ErrorCode.UNKNOWN_ERROR,
    category: ErrorCategory.SYSTEM,
    severity: ErrorSeverity.MEDIUM,
    userMessage: message,
    technicalMessage: message,
    context: error instanceof Error ? { name: error.name, stack: error.stack } : undefined,
    isExpected: false,
    retryable: false,
  });
};

export const createApiErrorResult = (error: unknown) => {
  const normalized = fallbackError(error);
  const responseStatus =
    typeof error === "object" && error !== null && "response" in error
      ? (error as { response?: { status?: number } }).response?.status
      : undefined;

  return {
    data: null,
    error: normalized,
    statusCode:
      (normalized.context as { statusCode?: number } | undefined)?.statusCode ?? responseStatus,
  };
};
