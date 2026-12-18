import type { ClientSession } from 'mongoose';
import Transaction, { type ITransaction } from '../../../models/Transaction';
import { getPrimaryPlanCreditCount } from '@esparex/shared';

export interface WalletAmount {
    adCredits?: number;
    boostCredits?: number;
    spotlightCredits?: number;
    smartAlertSlots?: number;
}

export type CreditType = keyof WalletAmount;

export const buildWalletIncrement = (tx: ITransaction): WalletAmount => {
    const limits = tx.planSnapshot?.limits as Record<string, number> | undefined;
    const kind = tx.planSnapshot?.type;
    const primaryCredits = getPrimaryPlanCreditCount(tx.planSnapshot);
    const amount: WalletAmount = {};

    if (limits?.maxAds && limits.maxAds > 0) {
        amount.adCredits = limits.maxAds;
    }
    if (limits?.spotlightCredits && limits.spotlightCredits > 0) {
        amount.spotlightCredits = limits.spotlightCredits;
    }
    if (limits?.smartAlerts && limits.smartAlerts > 0) {
        amount.smartAlertSlots = limits.smartAlerts;
    }

    if (kind === 'AD_PACK' && !amount.adCredits) amount.adCredits = primaryCredits;
    if (kind === 'BOOST_AD' && !amount.boostCredits) amount.boostCredits = primaryCredits;
    if (kind === 'SPOTLIGHT' && !amount.spotlightCredits) amount.spotlightCredits = primaryCredits;
    if (kind === 'SMART_ALERT' && !amount.smartAlertSlots) amount.smartAlertSlots = primaryCredits;

    return amount;
};

export const hasWalletIncrement = (amount: WalletAmount) => Object.values(amount).some((value) => Number(value || 0) > 0);


interface RecordTransactionParams {
    userId: string;
    amount: WalletAmount | number;
    type: 'credit' | 'debit';
    reason: string;
    metadata?: Record<string, unknown>;
    session?: ClientSession;
}

/**
 * 4. Record a Transaction
 */
export const recordTransaction = async ({
    userId,
    amount,
    type,
    reason,
    metadata,
    session
}: RecordTransactionParams) => {
    // If credit/debit amount object is passed, build description string.
    const isAmountObj = typeof amount === 'object' && amount !== undefined;
    const descPrefix = type === 'credit' ? 'Credit' : 'Debit';

    let descriptionStr = reason;
    if (isAmountObj) {
        const details = Object.entries(amount)
            .filter(([, v]) => v && Number(v) > 0)
            .map(([k, v]) => `${k}=${type === 'credit' ? '+' : '-'}${v}`)
            .join(', ');
        descriptionStr = `${reason} | ${descPrefix}: ${details}`;
    }

    const transactionPayload = {
        userId,
        amount: isAmountObj ? 0 : Number(amount), // Internal credits are historically amount=0 in Transaction.
        status: 'SUCCESS',
        applied: true,
        description: descriptionStr,
        metadata: {
            operation: type,
            adjustment: isAmountObj ? amount : { value: amount },
            ...metadata
        }
    };

    const records = await Transaction.create([transactionPayload] as Record<string, unknown>[], { session });
    return records[0];
};
