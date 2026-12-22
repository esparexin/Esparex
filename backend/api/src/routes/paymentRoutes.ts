import express from 'express';
import * as paymentController from '../controllers/payment';
import { protect } from '../middleware/authMiddleware';
import { paymentRateLimiter, searchLimiter } from '../middleware/rateLimiter';
import { validateRequest } from '../middleware/validateRequest';
import * as Validators from '@esparex/core';

import { verifyPaymentWebhook } from '../middleware/verifyPaymentWebhook';
import { env, requireFinancialWrites } from '@esparex/core';
import { logger } from '@esparex/core';

if (env.NODE_ENV === 'production') {
    const missing = (['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'] as const)
        .filter((k) => !(env[k])?.trim());
    if (missing.length > 0) {
        // Warn but don't crash — payment routes will return 503 until keys are configured
        logger.warn('Payment routes are missing required production env variables', {
            missing,
            message: 'Payment features will return 503 until keys are configured.'
        });
    }
}

const router = express.Router();
const requireAvailability: express.RequestHandler = (_req, _res, next) => {
    requireFinancialWrites();
    next();
};


// Plans & Wallet Aggregated Dashboard Snapshot
router.get('/account/plans-wallet', protect, paymentController.getPlansWalletDashboard);

// Purchase History
router.get('/history', protect, paymentController.getPurchaseHistory);

// Get Invoice
router.get('/invoice/:id', protect, paymentController.getInvoice);

import { idempotencyMiddleware } from '../middleware/idempotency';

// Create Payment Order
router.post('/orders', protect, paymentRateLimiter, requireAvailability, idempotencyMiddleware, validateRequest(Validators.createPaymentOrderSchema), paymentController.createPaymentOrder);

// Verify Client Payment (Mobile Native Checkout Signature)
// Phase 1 audit P0 (F25): idempotency enabled (passthrough without
// `x-request-id`; 409 on duplicate). Fail-closed unification deferred to
// Phase 5 with ADR; middleware stays fail-open for non-payment routes.
router.post('/verify', protect, paymentRateLimiter, requireAvailability, idempotencyMiddleware, validateRequest(Validators.verifyPaymentSchema), paymentController.verifyPayment);

import * as creditController from '../controllers/payment/creditController';

// Credit Evaluation & Wallet Breakdown
router.post('/credits/evaluate', protect, creditController.evaluateCredits);
router.get('/credits/wallet', protect, creditController.getCreditWalletSummary);
router.get('/credits/history', protect, creditController.getCreditLedgerHistory);
router.post('/credits/renew-business', protect, requireAvailability, creditController.renewBusinessPlanController);


// Get Available Plans
router.get('/plans', searchLimiter, paymentController.getPlans);


// Webhook (Secured by HMAC Signature)
// ⚠️  RAZORPAY_WEBHOOK_SECRET must be set in .env — passing '' causes
//     verifyPaymentWebhook to throw at startup rather than silently using a
//     placeholder secret that any attacker could exploit.
router.post(
    '/webhook',
    verifyPaymentWebhook(env.RAZORPAY_WEBHOOK_SECRET ?? ''),
    paymentController.paymentWebhook
);

export default router;
