import { requireFinancialWrites } from '../../../config/financialAvailability';
import { createHash } from 'node:crypto';
import { PAYMENT_STATUS, type PurchaseIntent } from '@esparex/contracts';
import Transaction, { type ITransaction } from '../../../models/Transaction';
import { buildMockOrder, getRazorpayClient } from '../../../config/razorpay';
import { processSuccessfulPayment } from './PaymentProcessingService';

// Reserve the existing unique Mongo primary key before any external side effect.
// Keep the full digest to fail closed even on a truncated ObjectId collision.
function identity(reference: string) {
    const digest = createHash('sha256').update(reference).digest('hex');
    return { _id: digest.slice(0, 24), digest };
}

export async function findPurchase(intent: PurchaseIntent, planId: string) {
    const { _id, digest } = identity(intent.reference);
    const tx = await Transaction.findById(_id).readConcern('majority');
    if (!tx) return null;
    if (tx.metadata?.purchaseDigest !== digest || String(tx.userId) !== intent.userId ||
        String(tx.planId) !== planId || tx.amount !== intent.amount || tx.currency !== intent.currency) {
        return 'conflict';
    }
    return tx;
}

export async function reservePurchase(intent: PurchaseIntent, payload: Partial<ITransaction>) {
    requireFinancialWrites();
    const { _id, digest } = identity(intent.reference);
    const tx = new Transaction({
        ...payload, _id, metadata: { purchaseDigest: digest },
        gatewayOrderId: payload.paymentGateway === 'mock'
            ? buildMockOrder(intent.amount * 100, intent.currency).id : undefined
    });
    try {
        await tx.save({ w: 'majority' });
    } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 11000) return null;
        throw error;
    }
    return tx;
}

export async function resolvePurchase(tx: ITransaction, created: boolean) {
    requireFinancialWrites();
    if (!tx.gatewayOrderId) {
        if (tx.paymentGateway !== 'razorpay') return null;
        const { orders } = await getRazorpayClient();
        const receipt = `rcpt_${tx._id}`;
        const amount = Math.round(tx.amount * 100);
        // Only the successful inserter may issue create. An ambiguous call is
        // recovered by exact receipt, never by creating a replacement order.
        const matches = created
            ? [await orders.create({ receipt, amount, currency: tx.currency })]
            : (await orders.all({ receipt })).items.filter(order => order.receipt === receipt);
        const [order] = matches;
        if (matches.length !== 1 || !order?.id || order.receipt !== receipt ||
            Number(order.amount) !== amount || order.currency !== tx.currency) return null;
        const linked = await Transaction.findOneAndUpdate(
            { _id: tx._id, gatewayOrderId: { $exists: false }, applied: false },
            { $set: { gatewayOrderId: order.id } },
            { returnDocument: 'after', writeConcern: { w: 'majority' } }
        );
        if (!linked) return null;
        return linked;
    }

    if (tx.amount === 0 && !tx.applied && tx.status === PAYMENT_STATUS.INITIATED) {
        await processSuccessfulPayment({
            source: 'recovery', event: 'order.paid', gatewayOrderId: tx.gatewayOrderId,
            gatewayAmountPaise: 0, gatewayCurrency: tx.currency
        });
        return Transaction.findById(tx._id).readConcern('majority');
    }
    return tx;
}
