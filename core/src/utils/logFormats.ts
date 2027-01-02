import winston from 'winston';

const sensitive = new Set([
    'email', 'phone', 'phonenumber', 'mobile', 'password', 'token', 'authorization',
    'secret', 'creditcard', 'cardnumber', 'cvv', 'otp', 'passcode', 'cookie', 'set-cookie',
    'proxy-authorization', 'x-api-key', 'apikey', 'cookies', 'esparex_auth',
]);

function redact(value: unknown, ancestors: WeakSet<object>, key = ''): unknown {
    const field = key.toLowerCase();
    if (sensitive.has(field) || field.endsWith('token')) return '[REDACTED PII]';
    if (typeof value === 'string') return value.replace(/\bBearer\s+[^\s,]+/gi, 'Bearer [REDACTED PII]');
    if (!value || typeof value !== 'object' || value instanceof Date) return value;
    if (ancestors.has(value)) return '[Circular]';
    ancestors.add(value);
    const copy = Array.isArray(value)
        ? value.map(item => redact(item, ancestors))
        : Object.fromEntries(Object.entries(value).map(([name, item]) => [name, redact(item, ancestors, name)]));
    ancestors.delete(value);
    return copy;
}

const maskPII = winston.format(info => {
    const copy = { ...info };
    const ancestors = new WeakSet<object>();
    // Winston can merge symbol-keyed splat arguments back into the log record.
    for (const key of Reflect.ownKeys(copy)) {
        copy[key] = redact(copy[key], ancestors, typeof key === 'string' ? key : '');
    }
    return copy;
});

/**
 * Custom log format with timestamp and colors
 */
export const logFormat = winston.format.combine(
    winston.format.errors({ stack: true }),
    maskPII(),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.splat(),
    winston.format.json()
);

/**
 * Console format for development (human-readable)
 */
export const consoleFormat = winston.format.combine(
    winston.format.errors({ stack: true }),
    maskPII(),
    winston.format.colorize(),
    winston.format.timestamp({ format: 'HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
        let msg = `${String(timestamp)} [${level}]: ${String(message)}`;

        // Add metadata if present
        if (meta && Object.keys(meta).length > 0) {
            msg += ` ${JSON.stringify(meta)}`;
        }

        return msg;
    })
);
