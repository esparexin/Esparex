export interface AdContext {
    actor: 'USER' | 'ADMIN';
    authUserId: string; // The authenticated account ID (JWT subject)
    sellerId: string;   // The canonical ownership ID (inventory master)
    idempotencyKey?: string;
    requestId?: string;
    userRole?: string;
    allowQuotaBypass?: boolean;
    allowSuspendedUser?: boolean;
    allowDuplicateBypass?: boolean;
    duplicateBypassReason?: string;
    fraudRisk?: 'allow' | 'flag' | 'captcha' | 'moderation' | 'block';
    fraudScore?: number;
    business?: Record<string, unknown> | null;
}
