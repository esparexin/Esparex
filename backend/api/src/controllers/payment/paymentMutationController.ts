import { logger } from '@esparex/core';
import { env } from '@esparex/core';
import { Request, Response } from 'express';
import crypto from 'crypto';
import {
    findPurchase, reservePurchase, resolvePurchase,
    checkTransactionVelocity, findPendingTransaction, createPaymentTransaction, getUserForPayment,
} from '@esparex/core/domains/payments';
import { getPlanById } from '@esparex/core/domains/payments';
import { processSuccessfulPayment } from '@esparex/core/domains/payments';
import { respond } from "../../utils/respond";
import { ApiResponse, type CreatePaymentOrderPayload, reservedOrderSchema, PAYMENT_STATUS } from "@esparex/contracts";
import { getPrimaryPlanCreditCount } from "@esparex/shared";
import { sendErrorResponse } from "../../utils/errorResponse";
import { buildMockOrder, getRazorpayClient, getRazorpayRuntimeConfig } from '@esparex/core';
import { logBusiness, logSecurity } from '@esparex/core';

const formatErrorDetails = (err: unknown): string => {
    if (err instanceof Error) return err.message;
    if (typeof err === 'string') return err;
    if (typeof err === 'object' && err !== null) {
        const obj = err as Record<string, unknown>;
        if (typeof obj.description === 'string') return obj.description;
        if (typeof obj.message === 'string') return obj.message;
        if (typeof obj.error === 'object' && obj.error !== null) {
            const inner = obj.error as Record<string, unknown>;
            if (typeof inner.description === 'string') return inner.description;
            if (typeof inner.message === 'string') return inner.message;
        }
        try {
            return JSON.stringify(err);
        } catch {
            return String(err);
        }
    }
    return String(err);
};

export const createPaymentOrder = async (req: Request, res: Response) => {
    try {
        if (!req.user) return sendErrorResponse(req, res, 401, 'Unauthorized');

        const { planId, purchase } = req.body as CreatePaymentOrderPayload;
        const normalizedPlanId = typeof planId === 'string' ? planId.trim() : '';
        if (!normalizedPlanId) return sendErrorResponse(req, res, 400, 'Plan ID required');

        const user = await getUserForPayment((req.user)._id);
        if (!user) return sendErrorResponse(req, res, 404, 'User not found');

        if (purchase && purchase.userId !== user._id.toString()) {
            return sendErrorResponse(req, res, 409, 'Purchase identity mismatch');
        }
        const razorpayConfig = await getRazorpayRuntimeConfig();
        const prefill = {
            keyId: razorpayConfig.keyId, userName: user.name || 'User',
            userEmail: user.email || '', userPhone: user.mobile || ''
        };
        const reply = async (tx: Parameters<typeof resolvePurchase>[0], created: boolean) => {
            const resolved = await resolvePurchase(tx, created);
            if (!resolved?.gatewayOrderId) return sendErrorResponse(req, res, 409, 'Awaiting order confirmation');
            logBusiness('order_created', {
                phase: created ? 'created' : 'reuse_existing', userId: user._id.toString(),
                transactionId: String(resolved._id), gatewayOrderId: resolved.gatewayOrderId
            });
            const data = reservedOrderSchema.parse({
                reference: purchase?.reference, transactionId: String(resolved._id), orderId: resolved.gatewayOrderId,
                status: resolved.status, amount: resolved.amount, currency: resolved.currency,
                ...prefill
            });
            return res.json(respond({ success: true, data }));
        };
        if (purchase) {
            const existing = await findPurchase(purchase, normalizedPlanId);
            if (existing === 'conflict') return sendErrorResponse(req, res, 409, 'Purchase identity mismatch');
            if (existing) return await reply(existing, false);
        }
        const plan = await getPlanById(normalizedPlanId);
        if (!plan || !plan.active) return sendErrorResponse(req, res, 404, 'Invalid or inactive plan');
        if (purchase && (purchase.amount !== plan.price || purchase.currency !== (plan.currency || 'INR'))) {
            return sendErrorResponse(req, res, 409, 'Purchase terms changed');
        }
        const isZeroCost = plan.price === 0;
        const isMock = isZeroCost || env.MOCK_PAYMENTS;

        if (!isMock && !razorpayConfig.enabled) {
            return sendErrorResponse(req, res, 503, 'Payments are currently unavailable');
        }

        const velocityCount = await checkTransactionVelocity(user._id, 60 * 60 * 1000);

        if (velocityCount >= 5) {
            logSecurity('payment_purchase_velocity_limit_exceeded', 'high', {
                userId: user._id.toString(), velocityCount
            });
            return sendErrorResponse(req, res, 429, 'Purchase rate limit exceeded. Please try again later.');
        }

        const existingPendingTransaction = await findPendingTransaction(user._id, plan._id, 10 * 60 * 1000);

        const payload = {
            userId: user._id,
            planId: plan._id,
            planSnapshot: {
                code: plan.code, name: plan.name, type: plan.type,
                credits: getPrimaryPlanCreditCount(plan),
                durationDays: plan.durationDays,
                limits: plan.limits,
                price: plan.price, currency: plan.currency || 'INR'
            },
            paymentGateway: isMock ? 'mock' : 'razorpay',
            amount: plan.price,
            currency: plan.currency || 'INR',
            status: PAYMENT_STATUS.INITIATED,
            applied: false
        };
        if (purchase) {
            // A pending order under another reference cannot prove this intent.
            if (existingPendingTransaction) return sendErrorResponse(req, res, 409, 'Another order is pending');
            const reserved = await reservePurchase(purchase, payload);
            if (!reserved) return sendErrorResponse(req, res, 409, 'Awaiting order confirmation');
            return await reply(reserved, true);
        }
        if (existingPendingTransaction?.gatewayOrderId) {
            logBusiness('order_created', {
                phase: 'reuse_existing',
                userId: user._id.toString(),
                transactionId: existingPendingTransaction._id.toString(),
                gatewayOrderId: existingPendingTransaction.gatewayOrderId
            });
            return res.json(respond<ApiResponse<unknown>>({ success: true, data: {
                ...prefill, orderId: existingPendingTransaction.gatewayOrderId,
                transactionId: existingPendingTransaction._id, amount: existingPendingTransaction.amount,
                currency: existingPendingTransaction.currency || plan.currency || 'INR'
            } }));
        }

        let rzpOrder;
        if (isMock) {
            rzpOrder = buildMockOrder(plan.price * 100, plan.currency || 'INR');
        } else {
            try {
                const razorpay = await getRazorpayClient();
                rzpOrder = await razorpay.orders.create({
                    amount: Math.round(plan.price * 100),
                    currency: plan.currency || 'INR',
                    receipt: `rcpt_${crypto.randomBytes(8).toString('hex')}`
                });
            } catch (rzpErr) {
                // P1-F29: paid orders never degrade to mock (zero-cost never
                // reaches here); outages surface as 502/503 with dev diagnostics.
                const errDetail = formatErrorDetails(rzpErr);
                logger.error('[PAYMENT] Razorpay order creation failed:', {
                    error: errDetail
                });
                throw new Error(`Razorpay API Error: ${errDetail}`);
            }
        }

        const transaction = await createPaymentTransaction({ ...payload, gatewayOrderId: rzpOrder.id });

        logBusiness('order_created', {
            phase: isZeroCost ? 'zero_cost_auto_fulfilled' : 'created',
            userId: user._id.toString(),
            transactionId: transaction._id.toString(),
            gatewayOrderId: rzpOrder.id,
            planId: plan._id.toString(),
            amount: plan.price
        });

        if (isZeroCost) {
            await processSuccessfulPayment({
                source: 'webhook',
                event: 'order.paid',
                gatewayOrderId: rzpOrder.id,
                gatewayAmountPaise: 0,
                gatewayCurrency: plan.currency || 'INR'
            });
        }

        res.json(respond<ApiResponse<unknown>>({ success: true, data: {
            ...prefill, orderId: rzpOrder.id, transactionId: transaction._id, amount: plan.price,
            status: isZeroCost ? PAYMENT_STATUS.SUCCESS : PAYMENT_STATUS.INITIATED, currency: plan.currency || 'INR'
        } }));
    } catch (error: unknown) {
        const errDetail = formatErrorDetails(error);
        logger.error('[Payment Order Error]', {
            detail: errDetail,
            planId: req.body?.planId,
            userId: req.user ? (req.user as { _id?: unknown })._id : undefined
        });
        const errorMessage = env.NODE_ENV === 'development' && errDetail
            ? `Failed to initiate payment: ${errDetail}`
            : 'Failed to initiate payment';
        sendErrorResponse(req, res, 500, errorMessage);
    }
};

