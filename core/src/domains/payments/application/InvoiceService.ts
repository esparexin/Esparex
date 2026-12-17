import type { IInvoice } from '../../../models/Invoice';
import type { ClientSession } from 'mongoose';
import type { PaymentUserLike, PaymentBusinessLike } from '../ports/InvoiceRepositoryPort';
import { invoiceRepository } from '../adapters/outbound/database/MongoInvoiceRepositoryAdapter';
import { generateInvoiceNumber } from '../../../utils/invoiceNumber';
import { generateInvoicePdf } from './InvoicePdfService';
import { type ITransaction } from '../../../models/Transaction';
import logger, { logBusiness } from '../../../utils/logger';
import { emailService } from '../../../domains/notifications/application/EmailService';
import { renderInvoiceEmail } from '../../../domains/notifications/templates/EmailLayout';
import { formatStableDate } from '@esparex/shared';
import { splitGstFromInclusive } from '../utils/gst';

export const PAYMENT_SAC_CODE = '998599';

export type { PaymentUserLike, PaymentBusinessLike, InvoiceFilters } from '../ports/InvoiceRepositoryPort';
export {
    getInvoices, findInvoiceForUpdate, saveInvoice, createInvoiceRecord, getInvoiceById, getInvoiceByIdOrTransaction,
} from '../adapters/outbound/database/MongoInvoiceRepositoryAdapter';

export const buildInvoicePayload = async (
    tx: ITransaction,
    session?: ClientSession | null
) : Promise<{ invoiceData: Partial<IInvoice>; user: PaymentUserLike | null; business?: PaymentBusinessLike | null }> => {
    const { user, business } = await invoiceRepository.billingProfile(tx.userId, session);
    const { subtotal, gstAmount, cgst: halfTax } = splitGstFromInclusive(tx.amount);
    const issuedAt = new Date();

    const gstin = typeof business?.gstNumber === 'string' ? business.gstNumber : undefined;

    return {
        user,
        business,
        invoiceData: {
            invoiceNumber: await generateInvoiceNumber(session || undefined),
            userId: tx.userId,
            transactionId: tx._id,
            planSnapshot: tx.planSnapshot,
            items: [{
                description: tx.planSnapshot?.name || tx.description || 'Esparex purchase',
                quantity: 1,
                unitPrice: subtotal,
                total: subtotal
            }],
            isGstInvoice: true,
            gstin,
            sacCode: PAYMENT_SAC_CODE,
            billingAddress: {
                line1: typeof business?.name === 'string' ? business.name : (typeof user?.name === 'string' ? user.name : undefined),
                line2: typeof business?.location?.address === 'string' ? business.location.address : undefined,
                city: typeof business?.location?.city === 'string'
                    ? business.location.city
                    : typeof user?.location?.city === 'string'
                        ? user.location.city
                        : undefined,
                country: 'India'
            },
            subtotal,
            cgst: halfTax,
            sgst: halfTax,
            igst: 0,
            total: tx.amount,
            amount: tx.amount,
            currency: tx.currency,
            status: 'SUCCESS',
            tax: {
                gst: gstAmount,
                total: tx.amount
            },
            issuedAt
        }
    };
};

export const ensureInvoicePdf = async (invoiceId?: string) => {
    if (!invoiceId) return;

    const invoice = await invoiceRepository.forPdf(invoiceId);
    if (!invoice || invoice.pdfUrl) return;

    const { user, business } = await invoiceRepository.billingProfile(invoice.userId);

    try {
        const pdfUser = business
            ? {
                name: typeof business.name === 'string' ? business.name : undefined,
                email: typeof business.email === 'string' ? business.email : undefined,
                mobile: typeof business.mobile === 'string' ? business.mobile : undefined,
            }
            : user
                ? {
                    name: typeof user.name === 'string' ? user.name : undefined,
                    email: typeof user.email === 'string' ? user.email : undefined,
                    mobile: typeof user.mobile === 'string' ? user.mobile : undefined,
                }
                : null;

        const pdfUrl = await generateInvoicePdf({
            invoiceNumber: invoice.invoiceNumber,
            transactionId: invoice.transactionId,
            items: invoice.items,
            billingAddress: invoice.billingAddress,
            amount: invoice.amount,
            currency: invoice.currency,
            issuedAt: invoice.issuedAt,
            subtotal: invoice.subtotal,
            cgst: invoice.cgst,
            sgst: invoice.sgst,
            igst: invoice.igst,
            total: invoice.total,
            gstin: invoice.gstin,
            sacCode: invoice.sacCode,
            user: pdfUser
        });

        if (!pdfUrl) return;

        await invoiceRepository.attachPdf(invoice._id, pdfUrl);

        logBusiness('invoice_generated', {
            invoiceId: invoice._id.toString(),
            invoiceNumber: invoice.invoiceNumber,
            pdfUrl
        });

        if (pdfUser?.email && typeof pdfUser.email === 'string' && pdfUser.email.includes('@')) {
            try {
                const invoiceDate = formatStableDate(invoice.issuedAt ?? new Date(), {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                });
                const invoiceHtml = renderInvoiceEmail({
                    invoiceNumber: invoice.invoiceNumber,
                    planName: invoice.items?.[0]?.description || 'Subscription Plan',
                    amount: `₹${(invoice.total || invoice.amount || 0).toLocaleString('en-IN')}`,
                    formattedDate: invoiceDate,
                    downloadUrl: pdfUrl,
                    userName: pdfUser.name,
                });
                await emailService.sendEmail(
                    pdfUser.email,
                    `Tax Invoice ${invoice.invoiceNumber} - Esparex`,
                    invoiceHtml
                );
                logger.info(`[InvoiceService] Sent invoice email to ${pdfUser.email} for invoice ${invoice.invoiceNumber}`);
            } catch (emailErr) {
                logger.warn(`[InvoiceService] Failed to send invoice email for invoice ${invoice.invoiceNumber}`, {
                    error: emailErr instanceof Error ? emailErr.message : String(emailErr)
                });
            }
        }
    } catch (error) {
        logger.error('Failed to generate invoice PDF after payment commit', {
            invoiceId: invoice._id.toString(),
            error: error instanceof Error ? error.message : String(error)
        });
    }
};

