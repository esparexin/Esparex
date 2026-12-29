import { requireFinancialWrites } from '../../../config/financialAvailability';
import { generateObjectId, requireObjectId } from '../../../utils/idUtils';
import type { ClientSession } from 'mongoose';
import UserWallet from '../../../models/UserWallet';
import Transaction from '../../../models/Transaction';
import Entitlement from '../../../models/Entitlement';
import { AppError } from '../../../shared-kernel/errors/AppError';
import { recordTransaction, type CreditType, type WalletAmount } from './WalletLedger';
export { buildWalletIncrement, hasWalletIncrement, recordTransaction, type CreditType, type WalletAmount } from './WalletLedger';
import { FEFOEntitlementConsumptionEngine } from '../../entitlements/application/FEFOEntitlementConsumptionEngine';
// P0-6: all UserWallet writes funnel through the entitlements-owned write API.
import {
    withWalletTransaction,
    adjustWalletCredits,
    readUniqueWallet, readMonthlyUsage,
    type WalletCreditField,
} from '../../entitlements/application/EntitlementWalletWriter';


// Preserve grant and FEFO consumption order across the four pools.
const creditPools = [
    ['adCredits', 'AD_POSTING', 'Ad Credits'],
    ['spotlightCredits', 'SPOTLIGHT_CAT', 'Spotlight Credits'],
    ['boostCredits', 'PUSH_TO_TOP', 'Boost Credits'],
    ['smartAlertSlots', 'SMART_ALERT_SLOT', 'Smart Alert Slots'],
] as const;

interface WalletOperationParams {
    userId: string;
    amount: WalletAmount;
    reason: string;
    metadata?: Record<string, unknown>;
    session?: ClientSession;
}

/**
 * Ensures wallet mutation runs inside a secure transaction.
 *
 * P0-6: canonical owner is entitlements (`EntitlementWalletWriter.withWalletTransaction`).
 * Re-exported here so existing importers keep working.
 */
export { withWalletTransaction };

/**
 * 1. Fetch wallet by userId
 */
export const getWallet = async (userId: string) => {
    const wallet = await readUniqueWallet(userId);
    const ads = await readMonthlyUsage(userId, 'monthlyFreeAdsUsed');
    const alerts = await readMonthlyUsage(userId, 'monthlyFreeAlertsUsed');
    return { ...wallet.toObject(), monthlyFreeAdsUsed: ads.used, monthlyFreeAlertsUsed: alerts.used, lastMonthlyReset: ads.cycle };
};

/**
 * 2. Credit Wallet & Grant Entitlements (SSOT)
 */
export const credit = async ({
    userId,
    amount,
    reason,
    metadata,
    session
}: WalletOperationParams) => {
    requireFinancialWrites();
    return withWalletTransaction(session, async (activeSession) => {
        const incrementPayload: Record<string, number> = {};
        const userObjId = requireObjectId(userId);
        const sourceId = metadata?.transactionId ? requireObjectId(String(metadata.transactionId)) : generateObjectId();

        const durationDays = Number(metadata?.durationDays || 30);
        const startsAt = new Date();
        const expiresAt = new Date(startsAt.getTime() + durationDays * 24 * 60 * 60 * 1000);

        for (const [field, type] of creditPools) {
            const quantity = amount[field];
            if (!quantity || quantity <= 0) continue;
            incrementPayload[field] = quantity;
            await Entitlement.create([{
                userId: userObjId, type, sourceType: 'PURCHASED_PACK', sourceId,
                quantity, consumed: 0, remaining: quantity, startsAt, expiresAt, status: 'ACTIVE',
            }], ...(activeSession ? [{ session: activeSession }] : []));
        }

        if (Object.keys(incrementPayload).length === 0) {
            throw new AppError('No valid credit amounts provided.', 400, 'INVALID_WALLET_OPERATION');
        }

        // Update UserWallet derived read snapshot via the entitlements-owned API (P0-6).
        const updatedWallet = await adjustWalletCredits({
            userId,
            delta: incrementPayload as Partial<Record<WalletCreditField, number>>,
            session: activeSession,
            upsert: true,
        });

        await recordTransaction({
            userId,
            amount,
            type: 'credit',
            reason,
            metadata,
            session: activeSession
        });

        return updatedWallet;
    });
};

/**
 * 3. Debit Wallet
 */
export const debit = async ({
    userId,
    amount,
    reason,
    metadata,
    session
}: WalletOperationParams) => {
    requireFinancialWrites();
    return withWalletTransaction(session, async (activeSession) => {
        const query = UserWallet.findOne({ userId });
        if (activeSession) query.session(activeSession);
        const wallet = await query;
        if (!wallet) {
            throw new AppError('Wallet not found for deduction.', 404, 'WALLET_NOT_FOUND');
        }

        const decrementPayload: Record<string, number> = {};

        for (const [field, , label] of creditPools) {
            const quantity = amount[field];
            if (!quantity) continue;
            if (wallet[field] < quantity) {
                throw new AppError(`Insufficient ${label}.`, 422, 'INSUFFICIENT_CREDITS');
            }
            decrementPayload[field] = -Math.abs(quantity);
        }

        if (Object.keys(decrementPayload).length === 0) {
            throw new AppError('No valid debit amounts provided.', 400, 'INVALID_WALLET_OPERATION');
        }

        // P0-6: wallet write via the entitlements-owned API.
        const updatedWallet = await adjustWalletCredits({
            userId,
            delta: decrementPayload as Partial<Record<WalletCreditField, number>>,
            session: activeSession,
        });

        // Synchronize Entitlement documents via FEFO (earliest expiring pack consumed first)
        for (const [field, type] of creditPools) {
            const quantity = amount[field];
            if (!quantity || quantity <= 0) continue;
            const debitResult = await FEFOEntitlementConsumptionEngine.consumeFEFO({
                userId, type, amount: quantity, reason, session: activeSession,
            });
            if ((type === 'AD_POSTING' || type === 'SMART_ALERT_SLOT') && !debitResult.success) {
                throw new AppError('Purchased credits unavailable.', 409, 'INSUFFICIENT_CREDITS');
            }
        }

        await recordTransaction({
            userId,
            amount,
            type: 'debit',
            reason,
            metadata,
            session: activeSession
        });

        return updatedWallet;
    });
};

/**
 * Canonical credit-consumption API.
 * Use this instead of duplicating wallet deduction logic in feature services.
 */
export const consumeCredit = async ({
    userId,
    creditType,
    amount = 1,
    reason,
    metadata,
    session
}: {
    userId: string;
    creditType: CreditType;
    amount?: number;
    reason: string;
    metadata?: Record<string, unknown>;
    session?: ClientSession;
}) => {
    if (!Number.isFinite(amount) || amount <= 0) {
        throw new AppError('Credit consumption amount must be a positive number.', 400, 'INVALID_WALLET_OPERATION');
    }

    return debit({
        userId,
        amount: { [creditType]: amount },
        reason,
        metadata,
        session
    });
};

// ── Typed model wrappers for controller shared files ─────────────────────────
const rawWalletModel: unknown = UserWallet;
export const WalletModel = rawWalletModel as { 
    findOne: (query: Record<string, unknown>) => {
        lean: () => Promise<Record<string, unknown> | null>;
    };
    create: (payload: Record<string, unknown>) => Promise<Record<string, unknown>>;
    findOneAndUpdate: (
        query: Record<string, unknown>,
        update: Record<string, unknown>,
        options: { upsert: boolean; new: boolean }
    ) => Promise<Record<string, unknown> | null>;
};

interface QueryChain {
    sort: (sortBy: Record<string, 1 | -1>) => QueryChain;
    skip: (skip: number) => QueryChain;
    limit: (limit: number) => QueryChain;
    select: (fields: string) => QueryChain;
    lean: () => Promise<Record<string, unknown>[]>;
}

const rawTransactionModel: unknown = Transaction;
export const TransactionModel = rawTransactionModel as { 
    find: (query: Record<string, unknown>) => QueryChain;
    countDocuments: (query: Record<string, unknown>) => Promise<number>;
};
