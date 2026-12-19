import Invoice, { type IInvoice } from '../../../../../models/Invoice';
import mongoose from 'mongoose';
import User from '../../../../../models/User';
import Business from '../../../../../models/Business';
import { escapeRegExp } from '../../../../../utils/stringUtils';
import type {
    InvoiceBillingPort, InvoiceFilters, InvoiceListItem, InvoiceListResult,
    InvoicePagination, PaymentBusinessLike, PaymentUserLike,
} from '../../../ports/InvoiceRepositoryPort';

const buildInvoiceQuery = async (filters: InvoiceFilters = {}) => {
    const query: Record<string, unknown> & { $or?: Array<Record<string, unknown>> } = {};

    if (filters.userId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(filters.userId)) throw new Error('Invalid invoice owner');
        query.userId = new mongoose.Types.ObjectId(filters.userId);
    }

    if (filters.status && filters.status !== 'all') {
        query.status = filters.status;
    }

    if (filters.search) {
        const safeSearch = escapeRegExp(filters.search);
        const searchOr: Array<Record<string, unknown>> = [
            { invoiceNumber: { $regex: safeSearch, $options: 'i' } },
        ];

        if (mongoose.Types.ObjectId.isValid(filters.search)) {
            searchOr.push({ _id: new mongoose.Types.ObjectId(filters.search) });
            searchOr.push({ transactionId: new mongoose.Types.ObjectId(filters.search) });
        }

        const users = await User.find({
            $or: [
                { firstName: { $regex: safeSearch, $options: 'i' } },
                { lastName: { $regex: safeSearch, $options: 'i' } },
                { name: { $regex: safeSearch, $options: 'i' } },
                { email: { $regex: safeSearch, $options: 'i' } },
                { mobile: { $regex: safeSearch, $options: 'i' } },
            ]
        }).select('_id');

        if (users.length > 0) {
            searchOr.push({ userId: { $in: users.map((user) => user._id) } });
        }

        query.$or = searchOr;
    }

    return query;
};

/**
 * Persistence for querying and managing invoices.
 */
export async function getInvoices(filters?: InvoiceFilters): Promise<InvoiceListResult>;
export async function getInvoices(
    filters: InvoiceFilters,
    pagination: InvoicePagination
): Promise<{ items: InvoiceListItem[]; total: number }>;
export async function getInvoices(
    filters: InvoiceFilters = {},
    pagination?: InvoicePagination
): Promise<InvoiceListResult | { items: InvoiceListItem[]; total: number }> {
    const query = await buildInvoiceQuery(filters);

    const invoiceQuery = Invoice.find(query)
        .populate('userId', 'name email mobile')
        .sort({ createdAt: -1 })
        .lean();

    if (!pagination) {
        return invoiceQuery.limit(100);
    }

    const [items, total] = await Promise.all([
        invoiceQuery.skip(pagination.skip).limit(pagination.limit),
        Invoice.countDocuments(query),
    ]);

    return {
        items,
        total,
    };
}

export const findInvoiceForUpdate = async (id: string) => {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    return Invoice.findById(id);
};

export const saveInvoice = async (invoice: { save: () => Promise<unknown> }) => {
    return invoice.save();
};

export const createInvoiceRecord = async (data: Record<string, unknown>) => {
    return Invoice.create(data);
};

export const getInvoiceById = async (id: string, userId?: string) => {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;

    const query: Record<string, unknown> = { _id: id };
    if (userId !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(userId)) return null;
        query.userId = new mongoose.Types.ObjectId(userId);
    }

    return Invoice.findOne(query)
        .populate('userId', 'name email mobile address')
        .lean();
};

export const getInvoiceByIdOrTransaction = async (id: string): Promise<IInvoice | null> => {
    const isObjectId = mongoose.isValidObjectId(id);
    const conditions: Array<Record<string, unknown>> = [];
    if (isObjectId) {
        conditions.push({ _id: id });
        conditions.push({ transactionId: id });
    }
    conditions.push({ invoiceNumber: id });
    return Invoice.findOne({ $or: conditions }).lean();
};

export const invoiceRepository: InvoiceBillingPort = {
    async billingProfile(userId, session) {
        const user = await User.findById(userId)
            .select('name email mobile location businessId')
            .session(session || null)
            .lean<PaymentUserLike | null>();

        let business: PaymentBusinessLike | null = null;
        if (user?.businessId) {
            business = await Business.findById(user.businessId).session(session || null).lean<PaymentBusinessLike | null>();
        }

        return { user, business };
    },
    async forPdf(id) {
        return Invoice.findById(id).lean();
    },
    async attachPdf(id, pdfUrl) {
        await Invoice.updateOne({ _id: id, pdfUrl: { $exists: false } }, { $set: { pdfUrl } });
    },
    async forPayment(transactionId, session) {
        const query = Invoice.findOne({ transactionId });
        return session ? query.session(session) : query;
    },
    async issue(data, session) {
        const invoices = await Invoice.create([data], ...(session ? [{ session }] : []));
        return invoices[0] || null;
    },
};
