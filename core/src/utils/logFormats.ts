import winston from 'winston';

const maskPII = winston.format((info) => {
    const piiFields = [
        'email', 'phone', 'phonenumber', 'mobile',
        'password', 'token', 'authorization', 'secret',
        'creditcard', 'cardnumber', 'cvv', 'otp', 'passcode'
    ];

    const mask = (obj: Record<string, unknown>, seen = new WeakSet<Record<string, unknown>>()): void => {
        if (!obj || typeof obj !== 'object' || seen.has(obj)) return;
        seen.add(obj);

        Object.keys(obj).forEach(key => {
            if (typeof obj[key] === 'string' && piiFields.includes(key.toLowerCase())) {
                obj[key] = '[REDACTED PII]';
            } else if (typeof obj[key] === 'object' && obj[key] !== undefined) {
                mask(obj[key] as Record<string, unknown>, seen);
            }
        });
    };

    mask(info);
    return info;
});

/**
 * Custom log format with timestamp and colors
 */
export const logFormat = winston.format.combine(
    maskPII(),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
);

/**
 * Console format for development (human-readable)
 */
export const consoleFormat = winston.format.combine(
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
