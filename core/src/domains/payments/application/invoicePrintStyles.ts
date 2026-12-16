export const invoicePrintStyles = `
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background-color: #f8fafc;
            color: #0f172a;
            line-height: 1.5;
            padding: 30px 15px;
        }
        .invoice-card {
            max-width: 800px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 16px;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01);
            border: 1px solid #e2e8f0;
            overflow: hidden;
        }
        .invoice-header {
            padding: 32px 36px;
            background: linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%);
            border-bottom: 1px solid #e2e8f0;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .brand-container {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .brand-logo {
            display: flex;
            align-items: center;
            gap: 10px;
            text-decoration: none;
        }
        .brand-text {
            font-size: 24px;
            font-weight: 900;
            color: #0f172a;
            letter-spacing: -0.5px;
        }
        .brand-tagline {
            font-size: 11px;
            color: #64748b;
            font-weight: 500;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .invoice-title-block {
            text-align: right;
        }
        .invoice-title {
            font-size: 20px;
            font-weight: 800;
            color: #0f172a;
            letter-spacing: 1px;
            text-transform: uppercase;
        }
        .invoice-num {
            font-size: 13px;
            font-weight: 700;
            color: #10b981;
            margin-top: 2px;
        }
        .status-badge {
            display: inline-block;
            margin-top: 6px;
            padding: 4px 10px;
            border-radius: 9999px;
            font-size: 11px;
            font-weight: 800;
            text-transform: uppercase;
            background: #dcfce7;
            color: #15803d;
            border: 1px solid #bbf7d0;
        }
        .invoice-body {
            padding: 36px;
        }
        .grid-meta {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
            margin-bottom: 36px;
            padding: 20px;
            background: #f8fafc;
            border-radius: 12px;
            border: 1px solid #f1f5f9;
        }
        .meta-col h3 {
            font-size: 11px;
            font-weight: 800;
            text-transform: uppercase;
            color: #64748b;
            letter-spacing: 0.5px;
            margin-bottom: 8px;
        }
        .meta-col p {
            font-size: 13px;
            color: #334155;
            margin-bottom: 3px;
        }
        .meta-col strong {
            color: #0f172a;
            font-weight: 700;
        }
        table.invoice-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 28px;
        }
        table.invoice-table th {
            background: #f1f5f9;
            color: #475569;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            padding: 12px 16px;
            text-align: left;
            border-bottom: 1px solid #cbd5e1;
        }
        table.invoice-table td {
            padding: 16px;
            font-size: 13px;
            color: #334155;
            border-bottom: 1px solid #f1f5f9;
        }
        .text-right { text-align: right; }
        .summary-container {
            display: flex;
            justify-content: flex-end;
            margin-bottom: 36px;
        }
        .summary-table {
            width: 300px;
            border-collapse: collapse;
        }
        .summary-table td {
            padding: 8px 12px;
            font-size: 13px;
            color: #475569;
        }
        .summary-table tr.total-row td {
            border-top: 2px solid #0f172a;
            font-size: 16px;
            font-weight: 900;
            color: #0f172a;
            padding-top: 12px;
        }
        .invoice-footer {
            padding: 24px 36px;
            background: #f8fafc;
            border-top: 1px solid #e2e8f0;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 12px;
            color: #64748b;
        }
        .print-actions {
            text-align: center;
            margin-top: 24px;
        }
        .btn-print {
            background: #10b981;
            color: #ffffff;
            border: none;
            padding: 10px 24px;
            font-size: 13px;
            font-weight: 700;
            border-radius: 8px;
            cursor: pointer;
            box-shadow: 0 4px 6px -1px rgba(16, 185, 129, 0.2);
            transition: background 0.2s;
        }
        .btn-print:hover { background: #059669; }
        @media print {
            body { background: #ffffff; padding: 0; }
            .invoice-card { border: none; box-shadow: none; border-radius: 0; }
            .print-actions { display: none; }
        }
    `;
