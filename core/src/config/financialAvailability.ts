import { AppError } from '../shared-kernel/errors/AppError';

// Reopening requires reconciliation and an explicit release change. No role,
// gateway key or client flag can lift the hold.
export function financialWritesHeld(): boolean {
    const { NODE_ENV, APP_ENV, NEXT_PUBLIC_APP_ENV, VERCEL_ENV, RENDER_ENV } = process.env;
    return (NODE_ENV !== 'test' && NODE_ENV !== 'development') ||
        [APP_ENV, NEXT_PUBLIC_APP_ENV, VERCEL_ENV, RENDER_ENV].some(
            value => /^(prod|production)$/i.test(value?.trim() ?? '')
        );
}

export function requireFinancialWrites(): void {
    if (financialWritesHeld()) {
        throw new AppError('Paid operations are temporarily unavailable.', 503, 'SERVICE_UNAVAILABLE');
    }
}
