import type { ClientSession } from 'mongoose';
import type { ProcessPaymentResponse } from '@esparex/contracts';
import Transaction, { type ITransaction } from '../../../models/Transaction';
import { matchesGatewayAmount, normalizeGatewayCurrency } from '../../../services/GatewayService';
import logger, { logBusiness, logSecurity } from '../../../utils/logger';
import AdminLog from '../../../models/AdminLog';

export type PaymentProcessingSource = 'webhook' | 'recovery';

export type ProcessPaymentParams = {
    gatewayPaymentId?: string;
    gatewayOrderId?: string;
    gatewayAmountPaise?: number;
    gatewayCurrency?: string;
    source: PaymentProcessingSource;
    event?: string;
};

type Verification = { tx: ITransaction } | { response: ProcessPaymentResponse };

export async function verifyPayment(params: ProcessPaymentParams, session: ClientSession | null): Promise<Verification> {
    const { gatewayPaymentId, gatewayOrderId, gatewayAmountPaise, gatewayCurrency, source, event } = params;
    const tx = (await Transaction.findOneAndUpdate(
        {
            $or: [
                ...(gatewayPaymentId ? [{ gatewayPaymentId }] : []),
                ...(gatewayOrderId ? [{ gatewayOrderId }] : [])
            ],
            applied: false
        },
        {
            $set: {
                status: 'SUCCESS',
                ...(gatewayPaymentId ? { gatewayPaymentId } : {}),
                ...(gatewayOrderId ? { gatewayOrderId } : {}),
                updatedAt: new Date()
            }
        },
        { returnDocument: 'after', ...(session ? { session } : {}) }
    )) as ITransaction | null;

    if (!tx) {
        let query = Transaction.findOne({
            $or: [
                ...(gatewayPaymentId ? [{ gatewayPaymentId }] : []),
                ...(gatewayOrderId ? [{ gatewayOrderId }] : [])
            ]
        });
        if (session) query = query.session(session);
        const existing = await query;

        if (session) {
            try { await session.abortTransaction(); } catch { /* ignore */ }
        }

        if (existing?.applied || (existing?.status === 'SUCCESS' && existing?.applied !== false)) {
            logBusiness('payment_verified', {
                phase: 'duplicate',
                source,
                event,
                transactionId: existing._id.toString(),
                gatewayPaymentId,
                gatewayOrderId
            });
            return { response: { result: 'duplicate', transactionId: existing._id.toString() } };
        }

        logger.warn('Payment event referenced unknown order', {
            source,
            event,
            gatewayPaymentId,
            gatewayOrderId
        });
        return { response: { result: 'missing', reason: 'unknown_order' } };
    }

    const amountMatches = matchesGatewayAmount(tx, gatewayAmountPaise);
    const currency = amountMatches ? normalizeGatewayCurrency(gatewayCurrency) : undefined;
    const expectedCurrency = amountMatches ? normalizeGatewayCurrency(tx.currency) : undefined;
    if (amountMatches && (!gatewayCurrency || currency === expectedCurrency)) return { tx };

    const reason = amountMatches ? 'currency_mismatch' : 'amount_mismatch';
    const details = amountMatches
        ? { gatewayCurrency: currency, expectedCurrency }
        : { gatewayAmountPaise, expectedAmountPaise: Math.round(tx.amount * 100) };
    tx.status = 'FAILED';
    tx.metadata = { ...tx.metadata, paymentFailure: { reason, source, ...details } };
    await tx.save(session ? { session } : {});
    if (session) await session.commitTransaction();

    const transactionId = tx._id.toString();
    const metadata = { gatewayPaymentId, gatewayOrderId, ...details };
    logSecurity(amountMatches ? 'payment_currency_mismatch' : 'payment_amount_mismatch', 'high', {
        transactionId, ...metadata,
    });
    void AdminLog.create({
        action: amountMatches ? 'PAYMENT_FAILED_CURRENCY_MISMATCH' : 'PAYMENT_FAILED_AMOUNT_MISMATCH',
        targetType: 'Transaction',
        targetId: transactionId,
        metadata,
    }).catch(err => logger.error('Failed to create AdminLog for payment failure', err));

    return { response: { result: 'failed', transactionId, reason } };
}
