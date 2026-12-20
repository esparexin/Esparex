import { Request, Response } from 'express';
import { formatAppDate } from "@esparex/shared";
import * as invoiceService from '@esparex/core/domains/payments';
import { renderInvoiceHtml } from '@esparex/core/domains/payments';
import { sendSuccessResponse, sendAdminError, sendPaginatedResponse } from '../../utils/adminBaseController';

export { createInvoice } from './adminInvoiceCreation';
/**
 * Get all invoices with pagination and filtering
 */
export const getAllInvoices = async (req: Request, res: Response) => {
    try {
        const page = Math.min(1000, Math.max(1, parseInt(req.query.page as string) || 1));
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 10));
        const skip = (page - 1) * limit;

        const { status, q } = req.query;

        const { items, total } = await invoiceService.getInvoices(
            {
                search: typeof q === 'string' ? q : undefined,
                status: typeof status === 'string' ? status : undefined,
            },
            { skip, limit }
        );

        return sendPaginatedResponse(res, { items, total, page, limit });

    } catch (error: unknown) {
        return sendAdminError(req, res, error);
    }
};

/**
 * Get Invoice By ID
 */
export const getInvoiceById = async (req: Request, res: Response) => {
    try {
        const invoiceId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!invoiceId) {
            return sendAdminError(req, res, 'Invoice not found', 404);
        }

        const invoice = await invoiceService.getInvoiceById(invoiceId);
        if (!invoice) {
            return sendAdminError(req, res, 'Invoice not found', 404);
        }
        return sendSuccessResponse(res, invoice);
    } catch (error: unknown) {
        return sendAdminError(req, res, error);
    }
};

/**
 * Get Printable Invoice (HTML version for browser printing)
 */
export const getPrintableInvoice = async (req: Request, res: Response) => {
    try {
        const invoiceDoc = await invoiceService.getInvoiceById(req.params.id as string);
        if (!invoiceDoc) {
            return sendAdminError(req, res, 'Invoice not found', 404);
        }
        const rawInvoiceDoc: unknown = invoiceDoc;
        const inv = rawInvoiceDoc as Record<string, unknown> & {
            invoiceNumber: string;
            issuedAt: string | Date;
            userId?: { name?: string; email?: string; mobile?: string };
            planSnapshot?: { name?: string; type?: string; credits?: number; price?: number };
            currency: string;
            amount: number;
            tax?: { gst?: number };
        };

        const planName = inv.planSnapshot?.name || 'Subscription Plan';
        const planType = inv.planSnapshot?.type || 'Service';
        const taxGst = inv.tax?.gst || 0;
        const subtotal = inv.amount - taxGst;
        const date = formatAppDate(inv.issuedAt, {
            year: 'numeric', month: 'long', day: 'numeric'
        });

        const html = renderInvoiceHtml({
            invoiceNumber: inv.invoiceNumber,
            date,
            orderId: String(inv.transactionId || inv.invoiceNumber),
            planName,
            planType,
            subtotal,
            taxGst,
            totalAmount: inv.amount,
            currency: inv.currency || 'INR',
            user: {
                name: inv.userId?.name,
                email: inv.userId?.email,
                mobile: inv.userId?.mobile,
            }
        });

        // Explicit contract exemption: printable invoice endpoint intentionally returns HTML.
        res.set('X-Esparex-Response-Mode', 'html-printable');
        res.set('Content-Type', 'text/html');
        return res.send(html);

    } catch (error: unknown) {
        return sendAdminError(req, res, error);
    }
};
