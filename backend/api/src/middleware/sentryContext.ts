import { Request, Response, NextFunction } from 'express';
import * as Sentry from '@sentry/node';
import { env } from '@esparex/core';
import type { IAuthUser } from '@esparex/core';

export type RequestWithUser = Request & {
    user?: IAuthUser;
    requestId?: string;
};

export type AppError = Error & {
    statusCode?: number;
    status?: number;
    stack?: string;
    details?: unknown;
    code?: string | number;
    path?: string;
    keyPattern?: Record<string, unknown>;
};

export const getUserId = (req: RequestWithUser): string | undefined => {
    if (typeof (req.user?._id) === 'string') return (req.user?._id);
    const raw = req.user?._id;
    if (typeof raw === 'string') return raw;
    if (raw && typeof raw.toString === 'function') return raw.toString();
    return undefined;
};

/**
 * Sentry request handler middleware
 * Adds request context to Sentry events
 *
 * @example
 * app.use(sentryRequestHandler);
 */
export function sentryRequestHandler(req: Request, res: Response, next: NextFunction) {
    void res;
    if (!env.SENTRY_DSN) {
        return next();
    }

    const authReq = req as RequestWithUser;

    // Set request context
    Sentry.setContext('request', {
        method: authReq.method,
        url: authReq.url,
        headers: authReq.headers,
        query: authReq.query,
    });

    // Set user if available
    if (authReq.user) {
        Sentry.setUser({
            id: getUserId(authReq),
            email: authReq.user?.email,
            role: authReq.user?.role,
        });
    }

    next();
}

/**
 * Sentry tracing handler middleware
 * Enables performance monitoring for requests
 *
 * @example
 * app.use(sentryTracingHandler);
 */
export function sentryTracingHandler(req: Request, res: Response, next: NextFunction) {
    void res;
    if (!env.SENTRY_DSN) {
        return next();
    }

    // Add breadcrumb for request
    Sentry.addBreadcrumb({
        category: 'http',
        message: `${req.method} ${req.url}`,
        level: 'info',
        data: {
            method: req.method,
            url: req.url,
            query: req.query,
        },
    });

    next();
}

/**
 * Sentry error handler middleware
 * Captures errors and sends them to Sentry
 *
 * @example
 * app.use(sentryErrorHandler);
 */
export function sentryErrorHandler(
    err: AppError,
    req: Request,
    res: Response,
    next: NextFunction
) {
    void res;
    if (!env.SENTRY_DSN) {
        return next(err);
    }

    const authReq = req as RequestWithUser;

    // Capture error in Sentry
    if (err.statusCode && err.statusCode >= 500) {
        Sentry.captureException(err, {
            extra: {
                method: authReq.method,
                url: authReq.url,
                body: authReq.body,
                query: authReq.query,
                params: authReq.params,
                userId: getUserId(authReq),
            },
        });
    }

    next(err);
}
