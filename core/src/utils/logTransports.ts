import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';
import { isProduction, isDevelopment, isTest } from '../config/env';
import { consoleFormat, logFormat } from './logFormats';

const isJestRuntime = typeof process.env.JEST_WORKER_ID !== 'undefined';

const shouldSilenceForTests = isTest || isJestRuntime;

/**
 * Create transports based on environment
 */
export const transports: winston.transport[] = [];

const loggerLevel = process.env.LOG_LEVEL || (isProduction ? 'info' : 'info');

// Console transport (always enabled except in tests)
if (!shouldSilenceForTests) {
    transports.push(
        new winston.transports.Console({
            format: isDevelopment ? consoleFormat : logFormat,
            level: loggerLevel,
        })
    );
}

// File transports (production and development, but never under Jest)
if (!shouldSilenceForTests && (isProduction || isDevelopment)) {
    const logsDir = path.join(process.cwd(), 'logs');

    // Error logs (separate file)
    transports.push(
        new DailyRotateFile({
            filename: path.join(logsDir, 'error-%DATE%.log'),
            datePattern: 'YYYY-MM-DD',
            level: 'error',
            maxSize: '20m',
            maxFiles: '14d',
            zippedArchive: true,
            format: logFormat,
        })
    );

    // Combined logs (all levels)
    transports.push(
        new DailyRotateFile({
            filename: path.join(logsDir, 'combined-%DATE%.log'),
            datePattern: 'YYYY-MM-DD',
            maxSize: '20m',
            maxFiles: '14d',
            zippedArchive: true,
            format: logFormat,
        })
    );

    // Debug logs (development only)
    if (isDevelopment) {
        transports.push(
            new DailyRotateFile({
                filename: path.join(logsDir, 'debug-%DATE%.log'),
                datePattern: 'YYYY-MM-DD',
                level: 'debug',
                maxSize: '20m',
                maxFiles: '7d',
                zippedArchive: true,
                format: logFormat,
            })
        );
    }
}

// Avoid "no transports" warnings in test environments
if (transports.length === 0) {
    transports.push(
        new winston.transports.Console({
            silent: true
        })
    );
}

/**
 * Winston logger instance
 */
export const winstonLogger = winston.createLogger({
    level: loggerLevel,
    format: logFormat,
    transports,
    exitOnError: false,
});
