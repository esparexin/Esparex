import winston from 'winston';
import { TraceContext } from "@esparex/shared";
import type { Logger as BaseLogger, LogDetails, LogLevel } from "@esparex/shared";
import { winstonLogger } from './logTransports';

/**
 * Wrapper to satisfy ../shared/observability.Logger interface
 */
class WinstonLoggerAdapter implements BaseLogger {
    get level(): string { return winstonLogger.level; }
    log(level: LogLevel, message: unknown, ...meta: unknown[]): void {
        const details = meta.length === 1 && typeof meta[0] === 'object' ? meta[0] as LogDetails : { meta };
        winstonLogger.log(level, message as string, { ...details, correlationId: TraceContext.getCorrelationId() });
    }
    debug(message: unknown, ...meta: unknown[]): void {
        const details = meta.length === 1 && typeof meta[0] === 'object' ? meta[0] as LogDetails : { meta };
        winstonLogger.debug(message as string, { ...details, correlationId: TraceContext.getCorrelationId() });
    }
    info(message: unknown, ...meta: unknown[]): void {
        const details = meta.length === 1 && typeof meta[0] === 'object' ? meta[0] as LogDetails : { meta };
        winstonLogger.info(message as string, { ...details, correlationId: TraceContext.getCorrelationId() });
    }
    warn(message: unknown, ...meta: unknown[]): void {
        const details = meta.length === 1 && typeof meta[0] === 'object' ? meta[0] as LogDetails : { meta };
        winstonLogger.warn(message as string, { ...details, correlationId: TraceContext.getCorrelationId() });
    }
    warning(message: unknown, ...meta: unknown[]): void {
        const details = meta.length === 1 && typeof meta[0] === 'object' ? meta[0] as LogDetails : { meta };
        winstonLogger.warn(message as string, { ...details, correlationId: TraceContext.getCorrelationId() });
    }
    error(message: unknown, ...meta: unknown[]): void {
        const details = meta.length === 1 && typeof meta[0] === 'object' ? meta[0] as LogDetails : { meta };
        winstonLogger.error(message as string, { ...details, correlationId: TraceContext.getCorrelationId() });
    }
    http(message: unknown, ...meta: unknown[]): void {
        const details = meta.length === 1 && typeof meta[0] === 'object' ? meta[0] as LogDetails : { meta };
        winstonLogger.http(message as string, { ...details, correlationId: TraceContext.getCorrelationId() });
    }
    child(defaultMeta: LogDetails): BaseLogger {
        return new WinstonLoggerAdapterChild(winstonLogger.child(defaultMeta));
    }
}

class WinstonLoggerAdapterChild implements BaseLogger {
    constructor(private wLogger: winston.Logger) {}
    get level(): string { return this.wLogger.level; }
    log(level: LogLevel, message: unknown, ...meta: unknown[]): void {
        this.wLogger.log(level, message as string, ...meta, { correlationId: TraceContext.getCorrelationId() });
    }
    debug(message: unknown, ...meta: unknown[]): void {
        this.wLogger.debug(message as string, ...meta, { correlationId: TraceContext.getCorrelationId() });
    }
    info(message: unknown, ...meta: unknown[]): void {
        this.wLogger.info(message as string, ...meta, { correlationId: TraceContext.getCorrelationId() });
    }
    warn(message: unknown, ...meta: unknown[]): void {
        this.wLogger.warn(message as string, ...meta, { correlationId: TraceContext.getCorrelationId() });
    }
    warning(message: unknown, ...meta: unknown[]): void {
        this.wLogger.warn(message as string, ...meta, { correlationId: TraceContext.getCorrelationId() });
    }
    error(message: unknown, ...meta: unknown[]): void {
        this.wLogger.error(message as string, ...meta, { correlationId: TraceContext.getCorrelationId() });
    }
    http(message: unknown, ...meta: unknown[]): void {
        this.wLogger.http(message as string, ...meta, { correlationId: TraceContext.getCorrelationId() });
    }
    child(defaultMeta: LogDetails): BaseLogger {
        return new WinstonLoggerAdapterChild(this.wLogger.child(defaultMeta));
    }
}

export const logger = new WinstonLoggerAdapter();
