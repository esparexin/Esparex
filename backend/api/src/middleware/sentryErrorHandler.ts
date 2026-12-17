/**
 * Sentry Error Handler Middleware
 *
 * Express middleware to capture errors in Sentry.
 * Should be added AFTER all routes but BEFORE other error handlers.
 *
 * @module middleware/sentryErrorHandler
 */
import { Request, Response, NextFunction } from 'express';
import { env } from '@esparex/core';
import { logger } from '@esparex/core';
import { sendErrorResponse } from "../utils/errorResponse";
import { ZodError } from 'zod';
import { isZodError } from '@esparex/core';
import { AuditService } from '@esparex/core/domains/analytics';
import { type AppError, type RequestWithUser, getUserId, sentryRequestHandler, sentryTracingHandler, sentryErrorHandler } from './sentryContext';

export { sentryRequestHandler, sentryTracingHandler, sentryErrorHandler } from './sentryContext';
type ConflictType = 'IDEMPOTENCY' | 'DUPLICATE_AD';

const resolveConflictType = (code: string | undefined): ConflictType => {
    if (typeof code === 'string' && code.startsWith('IDEMPOTENCY_')) {
        return 'IDEMPOTENCY';
    }
    return 'DUPLICATE_AD';
};

/**
 * Custom error handler that works with Sentry
 * Provides consistent error responses and logging
 *
 * @example
 * app.use(customErrorHandler);
 */
export function customErrorHandler(
    err: AppError,
    req: Request,
    res: Response,
    next: NextFunction
) {
    void next;
    const authReq = req as RequestWithUser;

    // Log error

    logger.error('Request error', {
        error: err.message,
        stack: err.stack,
        method: authReq.method,
        url: authReq.url,
        userId: getUserId(authReq),
        requestId: authReq.requestId,
    });

    // 🛡️ AUDIT HOOK: Log critical 5xx errors to persistent audit trail
    if (err.statusCode && err.statusCode >= 500) {
        AuditService.logEvent(
            {
                action: 'SYSTEM_ERROR_CRITICAL',
                targetType: 'System',
                metadata: {
                    message: err.message,
                    path: authReq.url,
                    method: authReq.method,
                }
            },
            {
                actorId: getUserId(authReq),
                actorType: 'user', // Defaulting to user context if available
                requestId: authReq.requestId
            }
        ).catch(auditErr => logger.error('Audit skip: failed to log system error', auditErr));
    }

    // Global Zod Validation Middleware
    const zodIssues = isZodError(err) ? err.issues : err instanceof ZodError ? err.issues : null;
    if (zodIssues) {
        const structuredErrors = Object.fromEntries(
            zodIssues.map((issue: { path: PropertyKey[]; message: string }) => [
                issue.path.map(String).join('.') || '_root',
                issue.message,
            ])
        );
        return sendErrorResponse(req, res, 400, 'Validation Error', {
            code: 'VALIDATION_ERROR',
            errors: structuredErrors,
            requestId: authReq.requestId
        });
    }

    // Global Mongoose Error Catching
    if (err.name === 'CastError') {
        return sendErrorResponse(req, res, 400, `Invalid ${err.path || 'reference'} value`, {
            code: 'INVALID_REFERENCE',
            requestId: authReq.requestId
        });
    }

    if (err.name === 'ValidationError') {
        return sendErrorResponse(req, res, 400, 'Data Validation Error', {
            code: 'VALIDATION_ERROR',
            details: err.message,
            requestId: authReq.requestId
        });
    }

    // Global Multer / File Upload Error Handling
    if (
        err.name === 'MulterError' ||
        err.code === 'INVALID_UPLOAD_TYPE' ||
        (err.message && /^invalid .*type:/i.test(err.message))
    ) {
        const message = err.name === 'MulterError' ? `Upload failed: ${err.message}` : err.message;
        const code = err.name === 'MulterError'
            ? `UPLOAD_${(err as { code?: string }).code || 'ERROR'}`
            : ((err.code as string | undefined) || 'INVALID_FILE_TYPE');

        return sendErrorResponse(req, res, 400, message, {
            code,
            requestId: authReq.requestId,
            ...(env.NODE_ENV === 'development' && { details: err.stack })
        });
    }

    const isMongoDuplicateKey =
        err.code === 11000 ||
        (err.message && (err.message.includes('E11000') || err.message.toLowerCase().includes('duplicate key')));

    if (isMongoDuplicateKey) {
        const code = 'DUPLICATE_AD';
        return sendErrorResponse(req, res, 409, 'A duplicate record was detected.', {
            code,
            message: 'A duplicate record was detected.',
            conflictType: resolveConflictType(code),
            requestId: authReq.requestId
        });
    }

    // Determine status code
    const statusCode = err.statusCode || err.status || 500;
    const errorCode = typeof err.code === 'string' && err.code.trim().length > 0
        ? err.code
        : undefined;
    const safeDetails = statusCode < 500 ? err.details : undefined;

    // Don't expose internal errors in production
    const message = statusCode >= 500 && env.NODE_ENV === 'production'
        ? 'Internal server error'
        : err.message || 'An error occurred';

    if (statusCode === 409) {
        const conflictCode = typeof err.code === 'string' && err.code.trim().length > 0
            ? err.code
            : 'CONFLICT';
        return sendErrorResponse(req, res, 409, message, {
            code: conflictCode,
            message,
            conflictType: resolveConflictType(conflictCode),
            requestId: authReq.requestId,
            ...(env.NODE_ENV === 'development' && {
                stack: err.stack,
                details: err.details,
            }),
        });
    }

    sendErrorResponse(req, res, statusCode, message, {
        ...(errorCode ? { code: errorCode } : {}),
        ...(safeDetails !== undefined ? { details: safeDetails } : {}),
        ...(env.NODE_ENV === 'development' && {
            stack: err.stack,
            details: err.details,
        }),
        requestId: authReq.requestId,
    });
}

export default {
    sentryRequestHandler,
    sentryTracingHandler,
    sentryErrorHandler,
    customErrorHandler,
};
