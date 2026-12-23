import type { AdContext } from '../../../../types';

export interface AdOrchestrationContext {
    authUserId: string; // The authenticated subject (JWT)
    sellerId: string;   // The canonical marketplace owner
    actor: 'USER' | 'ADMIN';
    idempotencyKey?: string;
    business?: AdContext['business'];
    requestId?: string;
    fraudRisk?: string;
    fraudScore?: number;
    allowQuotaBypass?: boolean;
    riskState?: string;
    ip?: string;
    deviceFingerprint?: string;
}
