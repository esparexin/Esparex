import logger from './logger';
import { withTimeout } from './operationTimeout';
import { registeredCircuitBreakers, type CircuitState, type CircuitBreakerOptions } from './circuitRegistry';

export { withTimeout, sleep, TimeoutError, isTimeoutError } from './operationTimeout';
export { getCircuitBreakerSnapshot, resetAllOpenCircuitBreakers, type CircuitBreakerOptions } from './circuitRegistry';

export class CircuitBreaker {
    private state: CircuitState = 'closed';
    private failureCount = 0;
    private halfOpenSuccessCount = 0;
    private openedAt = 0;
    private autoProbeTimer: NodeJS.Timeout | null = null;

    private readonly failureThreshold: number;
    private readonly cooldownMs: number;
    private readonly halfOpenSuccessThreshold: number;
    private readonly timeoutMs?: number;
    private readonly name: string;

    constructor(options: CircuitBreakerOptions) {
        this.name = options.name;
        this.failureThreshold = options.failureThreshold ?? 5;
        this.cooldownMs = options.cooldownMs ?? 30_000;
        this.halfOpenSuccessThreshold = options.halfOpenSuccessThreshold ?? 1;
        this.timeoutMs = options.timeoutMs;
        registeredCircuitBreakers.add(this);
    }

    private clearAutoProbeTimer(): void {
        if (!this.autoProbeTimer) return;
        clearTimeout(this.autoProbeTimer);
        this.autoProbeTimer = null;
    }

    private scheduleAutoProbe(): void {
        this.clearAutoProbeTimer();
        const timer = setTimeout(() => {
            this.autoProbeTimer = null;
            if (this.state === 'open') {
                this.transitionTo('half-open');
            }
        }, this.cooldownMs);
        timer.unref();
        this.autoProbeTimer = timer;
    }

    private transitionTo(next: CircuitState): void {
        if (this.state === next) return;
        this.state = next;
        this.halfOpenSuccessCount = 0;
        if (next !== 'open') this.clearAutoProbeTimer();
        if (next === 'closed') {
            this.failureCount = 0;
            this.openedAt = 0;
        } else if (next === 'open') {
            this.openedAt = Date.now();
            this.scheduleAutoProbe();
        }
        logger.warn('[CircuitBreaker] state transition', {
            breaker: this.name,
            state: this.state,
            failureCount: this.failureCount
        });
    }

    private beforeExecute(): void {
        if (this.state !== 'open') return;
        if (Date.now() - this.openedAt >= this.cooldownMs) {
            this.transitionTo('half-open');
            return;
        }
        throw new Error(`[CircuitBreaker:${this.name}] OPEN`);
    }

    private onSuccess(): void {
        if (this.state === 'half-open') {
            this.halfOpenSuccessCount += 1;
            if (this.halfOpenSuccessCount >= this.halfOpenSuccessThreshold) {
                this.transitionTo('closed');
            }
            return;
        }
        this.failureCount = 0;
    }

    private onFailure(error: unknown): void {
        this.failureCount += 1;

        logger.error('[CircuitBreaker] execution failure', {
            breaker: this.name,
            state: this.state,
            failureCount: this.failureCount,
            error: error instanceof Error ? error.message : String(error),
        });

        if (this.state === 'half-open' || this.failureCount >= this.failureThreshold) {
            this.transitionTo('open');
        }
    }

    async execute<T>(
        operation: () => Promise<T>,
        fallback?: (error: unknown) => Promise<T> | T
    ): Promise<T> {
        try {
            this.beforeExecute();
            const result = this.timeoutMs
                ? await withTimeout(operation, this.timeoutMs, this.name)
                : await operation();
            this.onSuccess();
            return result;
        } catch (error: unknown) {
            this.onFailure(error);
            if (fallback) {
                logger.warn('[CircuitBreaker] fallback executed', {
                    breaker: this.name,
                    error: error instanceof Error ? error.message : String(error),
                });
                return await fallback(error);
            }
            throw error;
        }
    }

    getState(): CircuitState {
        return this.state;
    }

    getName(): string {
        return this.name;
    }

    forceReset(reason = 'manual_reset'): void {
        if (this.state === 'closed') return;
        logger.warn('[CircuitBreaker] force reset', {
            breaker: this.name,
            previousState: this.state,
            reason,
        });
        this.transitionTo('closed');
    }
}
