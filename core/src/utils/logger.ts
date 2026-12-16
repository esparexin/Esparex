import { env, isTest } from '../config/env';
import type { LogDetails } from "@esparex/shared";
import { logger } from './logAdapter';
import { transports } from './logTransports';

export { logRequest, logQuery, logAuth, logSecurity, logExternalAPI } from './requestLogs';
/**
 * Log business event
 */
export function logBusiness(event: string, details: LogDetails = {}) {
    logger.info('Business Event', {
        event,
        ...details,
    });
}

/**
 * Log performance metric
 */
export function logPerformance(metric: string, value: number, unit: string = 'ms') {
    logger.debug('Performance Metric', {
        metric,
        value,
        unit,
    });
}

/**
 * Create a child logger with default metadata
 */
export function createChildLogger(defaultMeta: LogDetails = {}) {
    return logger.child(defaultMeta);
}

/**
 * Creates a request-contextual logger that automatically includes
 * requestId and userId in all subsequent log entries.
 */
export function withContext(req: { requestId?: string; user?: { id?: string; _id?: { toString(): string }; role?: string } }) {
    const context: LogDetails = {};
    if (req.requestId) context.requestId = req.requestId;
    if (req.user) {
        context.userId = req.user.id ?? req.user._id?.toString();
        context.role = req.user.role;
    }
    return logger.child(context);
}

/**
 * Stream for Morgan HTTP logger
 */
export const morganStream = {
    write: (message: string) => {
        logger.http(message.trim());
    },
};

// Log startup
if (!isTest && process.env.STARTUP_VERBOSE === 'true') {
    logger.info('Logger initialized', {
        environment: env.NODE_ENV,
        level: logger.level,
        transports: transports.map(t => t.constructor.name),
    });
}

export default logger;
