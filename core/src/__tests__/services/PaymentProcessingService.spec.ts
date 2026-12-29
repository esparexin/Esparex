const mockSession = {
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    abortTransaction: jest.fn(),
    endSession: jest.fn(),
    inTransaction: jest.fn().mockReturnValue(true),
};
const mockStartSession = jest.fn().mockResolvedValue(mockSession);
jest.mock("@esparex/core/events/LifecycleEventDispatcher", () => ({
    lifecycleEvents: { dispatch: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock("@esparex/core/config/db", () => ({
    getAdminConnection: () => ({ models: {}, model: jest.fn() }),
    getUserConnection: () => ({ startSession: mockStartSession, models: {}, model: jest.fn() }),
}));
jest.mock("@esparex/core/models/Business", () => ({}));
jest.mock("@esparex/core/models/User", () => ({}));
jest.mock("@esparex/core/models/Transaction", () => Object.assign(
    jest.fn((fields) => fields),
    { findOneAndUpdate: jest.fn(), findOne: jest.fn(), updateOne: jest.fn() },
));
jest.mock("@esparex/core/models/Invoice", () => ({ findOne: jest.fn(), create: jest.fn() }));
jest.mock("@esparex/core/models/AdminLog", () => ({ create: jest.fn().mockResolvedValue({}) }));
jest.mock("@esparex/core/domains/payments/application/WalletService", () => ({
    credit: jest.fn(),
    buildWalletIncrement: jest.fn().mockReturnValue({ spotlightCredits: 1 }),
    hasWalletIncrement: jest.fn().mockReturnValue(true),
}));
jest.mock("@esparex/core/domains/payments/application/RevenueAnalytics", () => ({
    recordRevenue: jest.fn(),
}));
jest.mock("@esparex/core/domains/payments/application/InvoiceService", () => ({
    buildInvoicePayload: jest.fn().mockResolvedValue({ invoiceData: { invoiceNumber: "ESP-2026-000001" } }),
    ensureInvoicePdf: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("@esparex/core/config/razorpay", () => ({ getRazorpayClient: jest.fn() }));
import { lifecycleEvents } from "../../events/LifecycleEventDispatcher";
import { ensureInvoicePdf } from "../../domains/payments/application/InvoiceService";
import Invoice from "../../models/Invoice";
import Transaction from "../../models/Transaction";
import { credit } from "../../domains/payments/application/WalletService";
import { recordRevenue } from "../../domains/payments/application/RevenueAnalytics";
import { processSuccessfulPayment, recoverPendingPayment } from "../../domains/payments/application/PaymentProcessingService";
describe("PaymentProcessingService", () => {
    beforeEach(() => { jest.clearAllMocks(); });
    const payment = {
        source: "webhook",
        gatewayPaymentId: "pay_456",
        gatewayOrderId: "order_456",
        gatewayAmountPaise: 19900,
        gatewayCurrency: "INR",
    } as const;

    it.each(['webhook', 'recovery'] as const)('holds %s before creating a session or issuing benefits', async source => {
        const runtime = jest.replaceProperty(process, 'env', { ...process.env, NODE_ENV: 'production' });
        try {
            await expect(processSuccessfulPayment({ ...payment, source })).rejects.toMatchObject({ statusCode: 503 });
            expect(mockStartSession).not.toHaveBeenCalled();
            expect(credit).not.toHaveBeenCalled();
            expect(Invoice.create).not.toHaveBeenCalled();
        } finally {
            runtime.restore();
        }
    });

    function preparePayment() {
        const tx = {
            _id: { toString: () => "tx-2" },
            userId: { toString: () => "user-1" },
            planSnapshot: { code: "SPOTLIGHT_1", name: "Spotlight 1", type: "SPOTLIGHT", credits: 1 },
            amount: 199,
            currency: "INR",
            metadata: {},
            applied: false,
            status: "INITIATED",
            save: jest.fn().mockResolvedValue(undefined),
        };
        (Transaction.findOneAndUpdate as jest.Mock).mockResolvedValue(tx);
        const bindSession = jest.fn().mockResolvedValue(null);
        (Invoice.findOne as jest.Mock).mockReturnValue({ session: bindSession });
        (Invoice.create as jest.Mock).mockResolvedValue([{ _id: "inv-1" }]);

        return { tx, bindSession };
    }

    function mockReplay(tx: ReturnType<typeof preparePayment>["tx"]) {
        (Transaction.findOneAndUpdate as jest.Mock).mockResolvedValueOnce(null);
        (Transaction.findOne as jest.Mock).mockReturnValue({ session: jest.fn().mockResolvedValue(tx) });
    }

    it("returns duplicate for already-applied webhook deliveries", async () => {
        const { tx } = preparePayment();
        mockReplay({ ...tx, applied: true, status: "SUCCESS" });
        await expect(processSuccessfulPayment(payment)).resolves.toEqual({ result: "duplicate", transactionId: "tx-2" });
        expect(credit).not.toHaveBeenCalled();
        expect(lifecycleEvents.dispatch).not.toHaveBeenCalled();
        expect(Invoice.create).not.toHaveBeenCalled();
        expect(mockSession.abortTransaction).toHaveBeenCalled();
    });

    it("does not publish success when commit fails", async () => {
        preparePayment();
        mockSession.commitTransaction.mockRejectedValueOnce(new Error("COMMIT_FAILED"));

        await expect(processSuccessfulPayment(payment)).rejects.toThrow("COMMIT_FAILED");

        expect(lifecycleEvents.dispatch).not.toHaveBeenCalled();
        expect(recordRevenue).not.toHaveBeenCalled();
        expect(ensureInvoicePdf).not.toHaveBeenCalled();
        expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });

    it("does not repeat a credit after a lost commit acknowledgement", async () => {
        const { tx } = preparePayment();
        mockSession.commitTransaction.mockRejectedValueOnce(new Error("UNKNOWN_COMMIT"));
        mockSession.inTransaction.mockReturnValueOnce(false);
        await expect(processSuccessfulPayment(payment)).rejects.toThrow("UNKNOWN_COMMIT");
        expect(mockSession.abortTransaction).not.toHaveBeenCalled();

        mockReplay(tx);
        await expect(processSuccessfulPayment(payment)).resolves.toMatchObject({ result: "duplicate" });
        expect(credit).toHaveBeenCalledTimes(1);
        expect(lifecycleEvents.dispatch).not.toHaveBeenCalled();
    });

    it("rejects concurrent deliveries without a session before credit and allows a later retry", async () => {
        preparePayment();
        const unavailable = new Error("SESSION_UNAVAILABLE");
        mockStartSession.mockRejectedValueOnce(unavailable).mockRejectedValueOnce(unavailable);
        const results = await Promise.allSettled([
            processSuccessfulPayment(payment),
            processSuccessfulPayment({ ...payment, source: "recovery" }),
        ]);

        expect(credit).not.toHaveBeenCalled();
        expect(Transaction.findOneAndUpdate).not.toHaveBeenCalled();
        expect(lifecycleEvents.dispatch).not.toHaveBeenCalled();
        for (const result of results) {
            expect(result).toEqual({ status: "rejected", reason: unavailable });
        }

        await expect(processSuccessfulPayment(payment)).resolves.toMatchObject({ result: "processed" });
        expect(credit).toHaveBeenCalledTimes(1);
        expect(credit).toHaveBeenCalledWith(expect.objectContaining({
            session: mockSession,
            metadata: expect.objectContaining({ transactionId: 'tx-2', gatewayPaymentId: payment.gatewayPaymentId }),
        }));
        expect(lifecycleEvents.dispatch).toHaveBeenCalledTimes(1);
    });

    it("closes a session whose transaction cannot start without attempting a credit", async () => {
        mockSession.startTransaction.mockImplementationOnce(() => { throw new Error("START_FAILED"); });
        mockSession.inTransaction.mockReturnValueOnce(false);
        await expect(processSuccessfulPayment(payment)).rejects.toThrow("START_FAILED");
        expect(Transaction.findOneAndUpdate).not.toHaveBeenCalled();
        expect(credit).not.toHaveBeenCalled();
        expect(mockSession.abortTransaction).not.toHaveBeenCalled();
        expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });

    it("propagates a concurrent write conflict and skips the already applied payment on retry", async () => {
        const { tx } = preparePayment();
        const otherSession = { ...mockSession, abortTransaction: jest.fn(), endSession: jest.fn() };
        mockStartSession.mockResolvedValueOnce(mockSession).mockResolvedValueOnce(otherSession);
        (Transaction.findOneAndUpdate as jest.Mock)
            .mockResolvedValueOnce(tx)
            .mockRejectedValueOnce(new Error("WRITE_CONFLICT"));
        mockReplay(tx);

        const outcomes = await Promise.allSettled([
            processSuccessfulPayment(payment),
            processSuccessfulPayment(payment),
        ]);
        expect(outcomes).toMatchObject([
            { status: "fulfilled", value: { result: "processed" } },
            { status: "rejected", reason: new Error("WRITE_CONFLICT") },
        ]);
        expect(otherSession.abortTransaction).toHaveBeenCalledTimes(1);
        expect(otherSession.endSession).toHaveBeenCalledTimes(1);
        await expect(processSuccessfulPayment(payment)).resolves.toMatchObject({ result: "duplicate" });
        expect(credit).toHaveBeenCalledTimes(1);
        expect(Invoice.create).toHaveBeenCalledTimes(1);
        expect(lifecycleEvents.dispatch).toHaveBeenCalledTimes(1);
    });

    it("processes a successful payment once and creates an invoice", async () => {
        const { tx, bindSession } = preparePayment();
        const result = await processSuccessfulPayment(payment);

        expect(result.result).toBe("processed");
        expect(Transaction.findOneAndUpdate).toHaveBeenCalledWith(
            expect.objectContaining({ applied: false }),
            expect.anything(),
            expect.objectContaining({ session: mockSession }),
        );
        expect(credit).toHaveBeenCalledWith(expect.objectContaining({ session: mockSession }));
        expect(tx.applied).toBe(true);
        expect(lifecycleEvents.dispatch).toHaveBeenCalledWith("payment.completed", expect.objectContaining({
            transactionId: "tx-2",
        }));
        expect(recordRevenue).toHaveBeenCalled();
        expect(tx.save).toHaveBeenCalledWith({ session: mockSession });
        expect(bindSession).toHaveBeenCalledWith(mockSession);
        expect(Invoice.create).toHaveBeenCalledTimes(1);
        expect(Invoice.create).toHaveBeenCalledWith([{ invoiceNumber: "ESP-2026-000001" }], { session: mockSession });
        expect(mockSession.commitTransaction).toHaveBeenCalled();
        expect(ensureInvoicePdf).toHaveBeenCalledWith("inv-1");
    });

    it("marks stale mock pending transactions as failed during recovery", async () => {
        const tx = new Transaction({
            _id: "tx-3",
            gatewayOrderId: "order_mock_123",
            paymentGateway: "mock",
            metadata: {},
        });

        const result = await recoverPendingPayment(tx);

        expect(result.result).toBe("failed");
        expect(Transaction.updateOne).toHaveBeenCalledWith(
            { _id: tx._id, applied: false },
            expect.objectContaining({ $set: expect.objectContaining({ status: "FAILED" }) })
        );
    });

    it.each([
        ["amount_mismatch", { gatewayAmountPaise: 100 }],
        ["currency_mismatch", { gatewayCurrency: "USD" }],
    ] as const)("commits %s without a credit or success event", async (reason, fields) => {
        const { tx } = preparePayment();
        const result = await processSuccessfulPayment({ ...payment, ...fields });
        expect(result).toMatchObject({ result: "failed", reason });
        expect(tx.status).toBe("FAILED");
        expect(tx.save).toHaveBeenCalledWith({ session: mockSession });
        expect(mockSession.commitTransaction).toHaveBeenCalledTimes(1);
        expect(credit).not.toHaveBeenCalled();
        expect(lifecycleEvents.dispatch).not.toHaveBeenCalled();
    });

    it("rolls back transaction if credit allocation fails", async () => {
        preparePayment();
        (credit as jest.Mock).mockRejectedValueOnce(new Error("WALLET_DOWN"));
        await expect(processSuccessfulPayment(payment)).rejects.toThrow("WALLET_DOWN");
        expect(mockSession.abortTransaction).toHaveBeenCalled();
        expect(mockSession.commitTransaction).not.toHaveBeenCalled();
        expect(lifecycleEvents.dispatch).not.toHaveBeenCalled();
    });
});
