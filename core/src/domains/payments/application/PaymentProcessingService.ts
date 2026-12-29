import { requireFinancialWrites } from '../../../config/financialAvailability';
import type { ClientSession } from 'mongoose';
import { getUserConnection } from '../../../config/db';
import { invoiceRepository } from '../adapters/outbound/database/MongoInvoiceRepositoryAdapter';
import Transaction, { type ITransaction } from '../../../models/Transaction';
import UserPlan from '../../../models/UserPlan';
import { credit, buildWalletIncrement, hasWalletIncrement } from './WalletService';
import { recordRevenue } from './RevenueAnalytics';
import { buildInvoicePayload, ensureInvoicePdf } from './InvoiceService';
import { GatewayService } from './GatewayService';
import { resolveCategoryName } from './TransactionService';
import logger, { logBusiness } from '../../../utils/logger';
import AdminLog from '../../../models/AdminLog';
import { lifecycleEvents } from '../../../events/LifecycleEventDispatcher';
import { DashboardFacade } from './DashboardFacade';
import type { ProcessPaymentResponse } from '@esparex/contracts';
import { verifyPayment, type ProcessPaymentParams } from './PaymentVerification';
export type { ProcessPaymentParams, PaymentProcessingSource } from './PaymentVerification';

/**
 * Orchestrator for successful payment flow.
 * Coordinates between Transaction, Wallet, and Invoice services.
 */
export async function processSuccessfulPayment(
    params: ProcessPaymentParams
): Promise<ProcessPaymentResponse> {
    requireFinancialWrites();
    const { gatewayPaymentId, gatewayOrderId, source, event } = params;
    if (!gatewayPaymentId && !gatewayOrderId) {
        logger.warn('Payment processing skipped because no gateway identifiers were provided', {
            source,
            event
        });
        return { result: 'missing', reason: 'missing_gateway_identifiers' };
    }

    logBusiness('payment_verified', {
        phase: 'start',
        source,
        event,
        gatewayPaymentId,
        gatewayOrderId
    });

    let session: ClientSession | undefined;
    try {
        session = await getUserConnection().startSession();
        session.startTransaction();
        const verified = await verifyPayment(params, session);
        if ('response' in verified) return verified.response;
        const { tx } = verified;
        const committedTransactionId = tx._id.toString();

        const walletIncrement = buildWalletIncrement(tx);
        const creditsWallet = hasWalletIncrement(walletIncrement);
        if (creditsWallet) {
            await credit({
                userId: tx.userId.toString(),
                amount: walletIncrement,
                reason: `Package Purchase: ${tx.planSnapshot?.name || tx.planSnapshot?.code}`,
                metadata: {
                    transactionId: committedTransactionId,
                    gatewayPaymentId,
                    gatewayOrderId,
                    source
                },
                session
            });
        }

        if (tx.planId) {
            await UserPlan.updateMany(
                { userId: tx.userId, status: 'active' },
                { $set: { status: 'expired', endDate: new Date() } },
                { session }
            );
            await UserPlan.create([{
                userId: tx.userId,
                planId: tx.planId,
                startDate: new Date(),
                endDate: tx.planSnapshot?.durationDays ? new Date(Date.now() + (Number(tx.planSnapshot.durationDays) * 86400000)) : null,
                status: 'active'
            }], { session });
        }

        let invoice = await invoiceRepository.forPayment(tx._id, session);
        if (!invoice) {
            const { invoiceData } = await buildInvoicePayload(tx, session);
            invoice = await invoiceRepository.issue(invoiceData, session);
        }

        tx.applied = true;
        tx.status = 'SUCCESS';
        await tx.save({ session });

        await session.commitTransaction();

        const committedInvoiceId = invoice?._id?.toString();
        if (creditsWallet) {
            logBusiness('wallet_updated', {
                transactionId: tx._id.toString(),
                userId: tx.userId.toString(),
                walletIncrement
            });
        }

        void DashboardFacade.invalidateCache(tx.userId.toString()).catch(() => {});

        try {
            void lifecycleEvents.dispatch('payment.completed', {
                transactionId: committedTransactionId,
                userId: tx.userId.toString(),
                planId: tx.planId?.toString() || '',
                planType: tx.planSnapshot?.type || '',
                amount: tx.amount,
                currency: tx.currency,
                gatewayOrderId: gatewayOrderId || '',
                gatewayPaymentId: gatewayPaymentId || ''
            });
        } catch (eventErr) {
            logger.error('[PAYMENT_PROCESSING] Failed to dispatch payment.completed event', eventErr);
        }

        logBusiness('payment_verified', {
            phase: 'committed',
            source,
            event,
            transactionId: committedTransactionId,
            invoiceId: committedInvoiceId
        });

        // 🛡️ Administrative Audit Logging
        void AdminLog.create({
            action: 'PAYMENT_VERIFIED',
            targetType: 'Transaction',
            targetId: committedTransactionId,
            metadata: {
                source,
                event,
                gatewayPaymentId,
                gatewayOrderId,
                invoiceId: committedInvoiceId
            }
        }).catch(err => logger.error('Failed to create AdminLog for payment', err));

        // Background tasks post-commit
        try {
            await recordRevenue(tx, resolveCategoryName(tx));
        } catch (analyticsError) {
            logger.error('Revenue analytics recording failed after payment commit', {
                transactionId: committedTransactionId,
                error: analyticsError instanceof Error ? analyticsError.message : String(analyticsError)
            });
        }

        await ensureInvoicePdf(committedInvoiceId);

        return {
            result: 'processed',
            transactionId: committedTransactionId,
            invoiceId: committedInvoiceId
        };

    } catch (error) {
        if (session?.inTransaction()) {
            try {
                await session.abortTransaction();
            } catch (abortError) {
                logger.error('Payment rollback failed', abortError);
            }
        }
        logger.error('Payment processing failed', {
            source,
            event,
            gatewayPaymentId,
            gatewayOrderId,
            error: error instanceof Error ? error.message : String(error)
        });
        throw error;
    } finally {
        if (session) {
            try {
                await session.endSession();
            } catch (closeError) {
                logger.error('Payment session cleanup failed', closeError);
            }
        }
    }
}

/**
 * Orchestrator for payment recovery.
 */
export async function recoverPendingPayment(tx: ITransaction): Promise<ProcessPaymentResponse> {
    requireFinancialWrites();
    const gatewayResult = await GatewayService.fetchRecoveryOutcome(tx);

    if (gatewayResult.status === 'success') {
        return processSuccessfulPayment({
            source: 'recovery',
            gatewayOrderId: gatewayResult.gatewayOrderId,
            gatewayPaymentId: gatewayResult.gatewayPaymentId,
            gatewayAmountPaise: gatewayResult.gatewayAmountPaise,
            gatewayCurrency: gatewayResult.gatewayCurrency
        });
    }

    if (gatewayResult.status === 'failed') {
        await Transaction.updateOne(
            { _id: tx._id, applied: false },
            {
                $set: {
                    status: 'FAILED',
                    updatedAt: new Date(),
                    metadata: {
                        ...tx.metadata,
                        paymentFailure: {
                            reason: gatewayResult.reason,
                            source: 'recovery'
                        }
                    }
                }
            }
        );

        logBusiness('payment_verified', {
            phase: 'recovery_failed',
            transactionId: tx._id.toString(),
            gatewayOrderId: tx.gatewayOrderId,
            reason: gatewayResult.reason
        });

        return { result: 'failed', transactionId: tx._id.toString(), reason: gatewayResult.reason };
    }

    logger.warn('Pending payment recovery unresolved', {
        transactionId: tx._id.toString(),
        gatewayOrderId: tx.gatewayOrderId,
        reason: gatewayResult.reason
    });

    return { result: 'missing', transactionId: tx._id.toString(), reason: gatewayResult.reason };
}
