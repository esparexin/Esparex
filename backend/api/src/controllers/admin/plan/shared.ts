import { Request } from 'express';
import { AppError } from '@esparex/core';

export const getErrorMessage = (error: unknown): string =>
    error instanceof Error ? error.message : 'Unexpected error';

export const getRequiredPlanId = (req: Request): string => {
    const rawId = req.params.id;
    if (typeof rawId !== 'string' || !rawId.trim()) {
        throw new AppError('Invalid plan ID', 400, 'INVALID_PLAN_ID');
    }
    return rawId;
};
