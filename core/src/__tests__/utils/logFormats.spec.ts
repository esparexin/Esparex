import { consoleFormat, logFormat } from '../../utils/logFormats';

describe.each([logFormat, consoleFormat])('request log redaction', format => {
    it('keeps authentication inputs intact and masks nested credentials and splat metadata', () => {
        const headers = Object.freeze({ authorization: 'Bearer private-value', Cookie: 'session-value' });
        const nested = Object.freeze([{ refreshToken: 'refresh-value', email: 'email-value' }]);
        const meta = { headers, nested, correlationId: 'trace-id' };
        const entry = {
            message: 'request', level: 'info', ...meta,
            [Symbol.for('level')]: 'info', [Symbol.for('splat')]: [meta],
        };
        const output = format.transform(entry);
        if (typeof output === 'boolean') throw new Error('Missing log output');
        const line = String(output[Symbol.for('message')]);
        expect(line).toContain('trace-id');
        expect(line).toContain('[REDACTED PII]');
        expect(line).not.toContain('-value');
        expect(headers.authorization).toBe('Bearer private-value');
        expect(nested[0]?.email).toBe('email-value');
    });

    it('handles cyclic metadata and bearer errors without leaking the credential', () => {
        const context: Record<string, unknown> = {};
        context.self = context;
        const output = format.transform({
            message: 'invalid Bearer private-value', level: 'error', context, [Symbol.for('level')]: 'error',
        });
        if (typeof output === 'boolean') throw new Error('Missing log output');
        expect(String(output[Symbol.for('message')])).not.toContain('private-value');
        expect(context.self).toBe(context);
    });
});
