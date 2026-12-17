import { ESPAREX_COMPANY_IDENTITY } from '@esparex/contracts';
import { invoicePrintStyles } from './invoicePrintStyles';

export interface RenderInvoiceHtmlInput {
    invoiceNumber: string;
    date: string;
    orderId: string;
    planName: string;
    planType: string;
    subtotal: number;
    taxGst: number;
    totalAmount: number;
    currency?: string;
    gstin?: string;
    sacCode?: string;
    user?: {
        name?: string;
        email?: string;
        mobile?: string;
    } | null;
}

/**
 * Renders the authoritative, responsive HTML tax invoice with official embedded brand logo,
 * clean typography, print stylesheet, and statutory verification notes.
 */
export const renderInvoiceHtml = (input: RenderInvoiceHtmlInput): string => {
    const currency = input.currency || 'INR';
    const currencySymbol = currency === 'INR' ? '₹' : `${currency} `;
    const gstin = input.gstin || ESPAREX_COMPANY_IDENTITY.gstin;
    const sacCode = input.sacCode || ESPAREX_COMPANY_IDENTITY.sacCode;
    const user = input.user || {};
    const logoSrc = ESPAREX_COMPANY_IDENTITY.logo.dataUri;

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Tax Invoice - ${input.invoiceNumber} | Esparex</title>
    <style>${invoicePrintStyles}</style>
</head>
<body>
    <div class="invoice-card">
        <div class="invoice-header">
            <div class="brand-container">
                <div class="brand-logo">
                    ${logoSrc ? `<img src="${logoSrc}" alt="${ESPAREX_COMPANY_IDENTITY.tradeName}" style="height: 38px; width: auto; max-width: 180px; object-fit: contain;" />` : `<span class="brand-text">${ESPAREX_COMPANY_IDENTITY.tradeName}</span>`}
                </div>
                <div class="brand-tagline">${ESPAREX_COMPANY_IDENTITY.tagline}</div>
            </div>
            <div class="invoice-title-block">
                <div class="invoice-title">Tax Invoice</div>
                <div class="invoice-num">${input.invoiceNumber}</div>
                <div class="status-badge">PAID</div>
            </div>
        </div>

        <div class="invoice-body">
            <div class="grid-meta">
                <div class="meta-col">
                    <h3>Billed From (Seller)</h3>
                    <p><strong>${ESPAREX_COMPANY_IDENTITY.legalName}</strong></p>
                    <p>${ESPAREX_COMPANY_IDENTITY.address.line1}</p>
                    <p>${ESPAREX_COMPANY_IDENTITY.address.city}, ${ESPAREX_COMPANY_IDENTITY.address.state} ${ESPAREX_COMPANY_IDENTITY.address.pincode}</p>
                    <p><strong>GSTIN:</strong> ${gstin}</p>
                    <p><strong>SAC Code:</strong> ${sacCode}</p>
                    <p>${ESPAREX_COMPANY_IDENTITY.supportEmail}</p>
                </div>
                <div class="meta-col">
                    <h3>Billed To (Customer)</h3>
                    <p><strong>${user.name || 'Valued Customer'}</strong></p>
                    ${user.email ? `<p>${user.email}</p>` : ''}
                    <p>${user.mobile || '-'}</p>
                    <p><strong>Invoice Date:</strong> ${input.date}</p>
                    <p><strong>Payment Order:</strong> ${input.orderId}</p>
                </div>
            </div>

            <table class="invoice-table">
                <thead>
                    <tr>
                        <th>Item Description</th>
                        <th>Category / Type</th>
                        <th>SAC Code</th>
                        <th class="text-right">Price</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>
                            <strong>${input.planName}</strong><br>
                            <span style="font-size: 11px; color: #64748b;">Order Ref: ${input.orderId}</span>
                        </td>
                        <td>${input.planType}</td>
                        <td>${sacCode}</td>
                        <td class="text-right">${currencySymbol}${input.subtotal.toFixed(2)}</td>
                    </tr>
                </tbody>
            </table>

            <div class="summary-container">
                <table class="summary-table">
                    <tr>
                        <td>Subtotal (Base Price):</td>
                        <td class="text-right">${currencySymbol}${input.subtotal.toFixed(2)}</td>
                    </tr>
                    <tr>
                        <td>GST (18% Applicable):</td>
                        <td class="text-right">${currencySymbol}${input.taxGst.toFixed(2)}</td>
                    </tr>
                    <tr class="total-row">
                        <td>Total Amount Paid:</td>
                        <td class="text-right">${currencySymbol}${input.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                </table>
            </div>
        </div>

        <div class="invoice-footer">
            <div>
                <strong>Verification:</strong> Verified Electronic Tax Invoice
            </div>
            <div>
                Computer-generated invoice. No physical signature required.
            </div>
        </div>
    </div>

    <div class="print-actions">
        <button onclick="window.print()" class="btn-print">🖨️ Print Invoice</button>
    </div>
</body>
</html>`;
};
