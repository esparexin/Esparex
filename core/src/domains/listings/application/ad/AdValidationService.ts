import { BusinessErrorCode } from '@esparex/contracts';
import { AppError } from '../../../../shared-kernel/errors/AppError';

export type DuplicateAwareError = AppError & {
    isDuplicate?: boolean;
    code?: string;
};

const DUPLICATE_AD_MESSAGE = 'You already have an active listing for this device at this location.';

export const createDuplicateError = (
    message = DUPLICATE_AD_MESSAGE,
    matchedAdId?: string
): DuplicateAwareError => {
    const err = new AppError(message, 409, BusinessErrorCode.DUPLICATE_AD) as DuplicateAwareError;
    err.isDuplicate = true;
    if (matchedAdId) {
        err.details = { matchedAdId };
    }
    return err;
};
