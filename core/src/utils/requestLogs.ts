import type { LogDetails } from "@esparex/shared";
import { logger } from './logAdapter';

/**
 * Log levels:
 * - error: 0 - Critical errors that need immediate attention
 * - warn: 1 - Warning messages
 * - info: 2 - General informational messages
 * - http: 3 - HTTP request logs
 * - debug: 4 - Detailed debug information
 */

/**
 * Helper functions for common logging patterns
 */

/**
 * Log HTTP request
 */
export function logRequest(method: string, url: string, statusCode: number, duration: number, userId?: string) {
    logger.http('HTTP Request', {
        method,
        url,
        statusCode,
        duration: `${duration}ms`,
        userId,
    });
}

/**
 * Log database query
 */
export function logQuery(operation: string, collection: string, duration: number, error?: Error) {
    if (error) {
        logger.error('Database Query Failed', {
            operation,
            collection,
            duration: `${duration}ms`,
            error: error.message,
            stack: error.stack,
        });
    } else {
        logger.debug('Database Query', {
            operation,
            collection,
            duration: `${duration}ms`,
        });
    }
}

/**
 * Log authentication event
 */
export function logAuth(
    event: 'login' | 'logout' | 'register' | 'failed',
    userId?: string,
    details: LogDetails = {}
) {
    logger.info('Authentication Event', {
        event,
        userId,
        ...details,
    });
}

/**
 * Log security event
 */
export function logSecurity(
    event: string,
    severity: 'low' | 'medium' | 'high' | 'critical',
    details: LogDetails = {}
) {
    logger.warn('Security Event', {
        event,
        severity,
        ...details,
    });
}

/**
 * Log external API call
 */
export function logExternalAPI(service: string, endpoint: string, durationMs: number, success: boolean, error?: Error) {
    // 📊 RECORD PROMETHEUS METRIC
    import('./metrics.js').then(({ externalApiDuration: prometheusMetric }) => {
        prometheusMetric.labels(service, endpoint, success ? 'success' : 'failed').observe(durationMs / 1000);
    }).catch(() => {});

    if (error) {
        logger.error('External API Call Failed', {
            service,
            endpoint,
            duration: `${durationMs}ms`,
            error: error.message,
        });
    } else {
        logger.debug('External API Call', {
            service,
            endpoint,
            duration: `${durationMs}ms`,
            success,
        });
    }
}
