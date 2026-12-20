const mockSession = {
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    abortTransaction: jest.fn(),
    endSession: jest.fn(),
};

jest.mock("@esparex/core/config/db", () => ({
    getAdminConnection: () => ({
        models: {},
        model: jest.fn().mockReturnValue({}),
    }),
    getUserConnection: () => ({
        startSession: jest.fn().mockResolvedValue(mockSession),
        models: {},
        model: jest.fn().mockReturnValue({}),
    }),
}));

jest.mock("@esparex/core/models/Business", () => ({
    __esModule: true,
    default: {},
}));

jest.mock("@esparex/core/models/Transaction", () => ({
    __esModule: true,
    default: {
        findOneAndUpdate: jest.fn(),
        findOne: jest.fn(),
        updateOne: jest.fn(),
    },
}));

jest.mock("@esparex/core/models/Invoice", () => ({
    __esModule: true,
    default: { findOne: jest.fn(), create: jest.fn() },
}));

jest.mock("@esparex/core/models/User", () => ({
    __esModule: true,
    default: {},
}));

jest.mock("@esparex/core/models/AdminLog", () => ({
    __esModule: true,
    default: {
        create: jest.fn().mockResolvedValue({}),
    },
}));

jest.mock("@esparex/core/domains/payments/application/WalletService", () => ({
    credit: jest.fn(),
    buildWalletIncrement: jest.fn().mockReturnValue({ amounts: {} }),
    hasWalletIncrement: jest.fn().mockReturnValue(true),
}));

jest.mock("@esparex/core/domains/payments/application/RevenueAnalytics", () => ({
    recordRevenue: jest.fn(),
}));

jest.mock("@esparex/core/domains/payments/application/InvoiceService", () => ({
    buildInvoicePayload: jest.fn().mockResolvedValue({ invoiceData: { invoiceNumber: "ESP-2026-000001" } }),
    ensureInvoicePdf: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@esparex/core/config/razorpay", () => ({
    getRazorpayClient: jest.fn().mockResolvedValue({
        orders: {
            fetch: jest.fn(),
            fetchPayments: jest.fn(),
        },
        payments: {
            fetch: jest.fn(),
        },
    }),
}));

import { ensureInvoicePdf } from "../../domains/payments/application/InvoiceService";
import Invoice from "../../models/Invoice";
import Transaction from "../../models/Transaction";
import { credit } from "../../domains/payments/application/WalletService";
import { recordRevenue } from "../../domains/payments/application/RevenueAnalytics";
import { processSuccessfulPayment, recoverPendingPayment } from "../../domains/payments/application/PaymentProcessingService";

describe("PaymentProcessingService", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockSession.startTransaction.mockReset();
        mockSession.commitTransaction.mockReset();
        mockSession.abortTransaction.mockReset();
        mockSession.endSession.mockReset();
    });

    it("returns duplicate for already-applied webhook deliveries", async () => {
        const mockFindOneAndUpdate = Transaction.findOneAndUpdate as jest.Mock;
        const mockFindOne = Transaction.findOne as jest.Mock;

        mockFindOneAndUpdate.mockResolvedValue(null);
        mockFindOne.mockReturnValue({
            session: jest.fn().mockResolvedValue({
                _id: { toString: () => "tx-1" },
                applied: true,
                status: "SUCCESS",
            }),
        });

        const result = await processSuccessfulPayment({
            source: "webhook",
            gatewayPaymentId: "pay_123",
            gatewayOrderId: "order_123",
        });

        expect(Invoice.create).not.toHaveBeenCalled();
        expect(result).toEqual({ result: "duplicate", transactionId: "tx-1" });
        expect(mockSession.abortTransaction).toHaveBeenCalled();
    });

    it("processes a successful payment once and creates an invoice", async () => {
        const tx = {
            _id: { toString: () => "tx-2" },
            userId: { toString: () => "user-1" },
            planSnapshot: {
                code: "SPOTLIGHT_1",
                name: "Spotlight 1",
                type: "SPOTLIGHT",
                credits: 1,
            },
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

        const result = await processSuccessfulPayment({
            source: "webhook",
            gatewayPaymentId: "pay_456",
            gatewayOrderId: "order_456",
            gatewayAmountPaise: 19900,
            gatewayCurrency: "INR",
        });

        expect(result.result).toBe("processed");
        expect(credit).toHaveBeenCalled();
        expect(recordRevenue).toHaveBeenCalled();
        expect(tx.save).toHaveBeenCalled();
        expect(bindSession).toHaveBeenCalledWith(mockSession);
        expect(Invoice.create).toHaveBeenCalledTimes(1);
        expect(Invoice.create).toHaveBeenCalledWith([{ invoiceNumber: "ESP-2026-000001" }], { session: mockSession });
        expect(mockSession.commitTransaction).toHaveBeenCalled();
        expect(ensureInvoicePdf).toHaveBeenCalledWith("inv-1");
    });

    it("marks stale mock pending transactions as failed during recovery", async () => {
        const tx = {
            _id: { toString: () => "tx-3" },
            gatewayOrderId: "order_mock_123",
            paymentGateway: "mock",
            metadata: {},
        };

        const result = await recoverPendingPayment(tx as any);

        expect(result.result).toBe("failed");
        expect(Transaction.updateOne).toHaveBeenCalledWith(
            { _id: tx._id, applied: false },
            expect.objectContaining({
                $set: expect.objectContaining({
                    status: "FAILED",
                }),
            })
        );
    });

    it("fails if payment amount does not match transaction amount (Security Protection)", async () => {
        const tx = {
            _id: { toString: () => "tx-4" },
            amount: 500,
            status: "INITIATED",
            applied: false,
            save: jest.fn().mockResolvedValue(undefined),
        };

        (Transaction.findOneAndUpdate as jest.Mock).mockResolvedValue(tx);

        const result = await processSuccessfulPayment({
            source: "webhook",
            gatewayPaymentId: "pay_bad",
            gatewayOrderId: "order_bad",
            gatewayAmountPaise: 100, // Fraudulent small amount
        });

        expect(result.result).toBe("failed");
        expect(result.reason).toBe("amount_mismatch");
        expect(tx.status).toBe("FAILED");
        expect(tx.save).toHaveBeenCalled();
    });

    it("fails if currency does not match", async () => {
        const tx = {
            _id: { toString: () => "tx-5" },
            amount: 500,
            currency: "INR",
            status: "INITIATED",
            applied: false,
            save: jest.fn().mockResolvedValue(undefined),
        };

        (Transaction.findOneAndUpdate as jest.Mock).mockResolvedValue(tx);

        const result = await processSuccessfulPayment({
            source: "webhook",
            gatewayPaymentId: "pay_currency",
            gatewayOrderId: "order_currency",
            gatewayAmountPaise: 50000,
            gatewayCurrency: "USD", // Mismatch
        });

        expect(result.result).toBe("failed");
        expect(result.reason).toBe("currency_mismatch");
    });

    it("rolls back transaction if credit allocation fails", async () => {
        const tx = {
            _id: { toString: () => "tx-6" },
            userId: "user-6",
            amount: 500,
            applied: false,
            status: "INITIATED",
        };

        (Transaction.findOneAndUpdate as jest.Mock).mockResolvedValue(tx);
        (credit as jest.Mock).mockRejectedValue(new Error("WALLET_DOWN"));

        await expect(processSuccessfulPayment({
            source: "webhook",
            gatewayPaymentId: "pay_err",
            gatewayAmountPaise: 50000,
        })).rejects.toThrow("WALLET_DOWN");

        expect(mockSession.abortTransaction).toHaveBeenCalled();
    });
});
