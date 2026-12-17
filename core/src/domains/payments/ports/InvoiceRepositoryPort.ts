import type { ClientSession, Types } from 'mongoose';
import type { IInvoice } from '../../../models/Invoice';

export interface InvoiceRepositoryPort {
    findById(id: string, session?: unknown): Promise<Record<string, unknown> | null>;
    findByTransactionId(transactionId: string, session?: unknown): Promise<Record<string, unknown> | null>;
    save(invoice: Record<string, unknown>, session?: unknown): Promise<Record<string, unknown>>;
}

export type PaymentUserLike = {
    name?: string;
    email?: string;
    mobile?: string;
    businessId?: Types.ObjectId | string | null;
    location?: {
        city?: string;
    };
};

export type PaymentBusinessLike = {
    name?: string;
    email?: string;
    mobile?: string;
    gstNumber?: string;
    location?: {
        address?: string;
        city?: string;
    };
};


export interface InvoiceFilters {
    search?: string;
    status?: string;
    userId?: string;
}

export type InvoicePagination = {
    skip: number;
    limit: number;
};

export type InvoiceListItem = unknown;
export type InvoiceListResult = InvoiceListItem[];

export interface InvoiceBillingPort {
    billingProfile(userId: Types.ObjectId | string, session?: ClientSession | null): Promise<{
        user: PaymentUserLike | null;
        business: PaymentBusinessLike | null;
    }>;
    forPdf(id: string): Promise<IInvoice | null>;
    attachPdf(id: Types.ObjectId, url: string): Promise<void>;
    forPayment(transactionId: Types.ObjectId, session?: ClientSession | null): Promise<IInvoice | null>;
    issue(data: Partial<IInvoice>, session?: ClientSession | null): Promise<IInvoice | null>;
}
