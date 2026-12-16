export class TimeoutError extends Error {
    public readonly code = 'TIMEOUT_ERROR';
    constructor(message: string) {
        super(message);
        this.name = 'TimeoutError';
    }
}

export const sleep = async (ms: number): Promise<void> =>
    new Promise((resolve) => setTimeout(resolve, ms));

export async function withTimeout<T>(
    operation: Promise<T> | (() => Promise<T>),
    timeoutMs: number,
    label: string
): Promise<T> {
    let timeoutHandle: NodeJS.Timeout | null = null;
    const timeoutPromise = new Promise<T>((_, reject) => {
        timeoutHandle = setTimeout(() => {
            reject(new TimeoutError(`${label} timed out after ${timeoutMs}ms`));
        }, timeoutMs);
    });

    try {
        const runtimePromise = typeof operation === 'function' ? operation() : operation;
        return await Promise.race([runtimePromise, timeoutPromise]);
    } finally {
        if (timeoutHandle) {
            clearTimeout(timeoutHandle);
        }
    }
}

export const isTimeoutError = (error: unknown): boolean =>
    error instanceof TimeoutError ||
    (error instanceof Error && error.message.toLowerCase().includes('timed out'));
