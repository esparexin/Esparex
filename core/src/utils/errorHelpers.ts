import { isError } from './errorClassification';

export { isError, isMongoError, isZodError, isValidationError, isDuplicateKeyError, isDuplicateError, isTimeoutError, isNetworkError, getErrorStatusCode } from './errorClassification';
/**
 * Extract standard error details from any error type
 * Returns normalized error information suitable for logging
 */
export function extractErrorDetails(error: unknown): {
    message: string;
    stack?: string;
    code?: string | number;
    details?: unknown;
} {
    if (isError(error)) {
        const err = error as Error & { code?: string | number; details?: unknown };
        return {
            message: err.message,
            stack: err.stack,
            code: err.code,
            details: err.details
        };
    }

    if (typeof error === 'string') {
        return { message: error };
    }

    if (typeof error === 'object' && error !== undefined) {
        const candidate = error as { message?: unknown; code?: string | number };
        return {
            message: typeof candidate.message === 'string' ? candidate.message : JSON.stringify(error),
            code: candidate.code,
            details: error
        };
    }

    return { message: String(error) };
}

/**
 * Add context to an error before rethrowing
 * Preserves original error while adding layer-specific context
 */
export function contextualizeError(error: unknown, context: string): Error {
    const details = extractErrorDetails(error);
    const contextError = isError(error) ? error : new Error(details.message);
    contextError.message = `${context}: ${details.message}`;
    return contextError;
}

/**
 * Get normalized error message suitable for user-facing responses
 */
export function getNormalizedErrorMessage(
    error: unknown,
    fallback = 'An unexpected error occurred'
): string {
    if (isError(error)) {
        return error.message || fallback;
    }

    if (typeof error === 'string') {
        return error;
    }

    if (typeof error === 'object' && error !== undefined) {
        const candidate = error as { message?: unknown };
        return typeof candidate.message === 'string' ? candidate.message : fallback;
    }

    return fallback;
}
