export type CircuitState = 'closed' | 'open' | 'half-open';

export interface CircuitBreakerOptions {
    name: string;
    failureThreshold?: number;
    cooldownMs?: number;
    halfOpenSuccessThreshold?: number;
    timeoutMs?: number;
}

interface ManagedCircuit {
    getName(): string;
    getState(): CircuitState;
    forceReset(reason: string): void;
}

export const registeredCircuitBreakers = new Set<ManagedCircuit>();

export const getCircuitBreakerSnapshot = (): Array<{
    name: string;
    state: CircuitState;
}> => {
    return Array.from(registeredCircuitBreakers.values()).map((breaker) => ({
        name: breaker.getName(),
        state: breaker.getState(),
    }));
};

export const resetAllOpenCircuitBreakers = (reason = 'system_recovery'): number => {
    let resetCount = 0;
    for (const breaker of registeredCircuitBreakers.values()) {
        if (breaker.getState() !== 'closed') {
            breaker.forceReset(reason);
            resetCount += 1;
        }
    }
    return resetCount;
};
