import { it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CreditLedgerHistoryCard } from '@/components/user/profile/cards/CreditLedgerHistoryCard';
import { RecentPaymentsCard } from '@/components/user/profile/cards/RecentPaymentsCard';

export function registerWalletDetails() {
  it('renders de-boxed credit history with dropdown filter and usage ledger', () => {
    const mockPacks = [
      {
        packId: 'pack-1',
        planName: 'Smart Alerts Pack',
        entitlementType: 'SMART_ALERT_SLOT' as const,
        sourceType: 'PURCHASED_PACK' as const,
        purchaseDate: '2026-09-01T00:00:00.000Z',
        totalGranted: 1,
        consumed: 0,
        remaining: 1,
        status: 'ACTIVE' as const,
        expiresAt: '2026-10-20T00:00:00.000Z',
      },
    ];

    const html = renderToStaticMarkup(
      <CreditLedgerHistoryCard creditPacks={mockPacks} />
    );

    expect(html).toContain('My Usage');
    // Filter dropdown trigger renders when multiple options exist
    expect(html).toContain('Filter activities');
    // Confirms the duplicate 4 boxes are successfully removed
    expect(html).not.toContain('Purchased Credit Allocations');
  });

  it('renders clean empty state with Browse Plans button on Free plan when no paid invoices exist', () => {
    // When array is empty
    const emptyHtml = renderToStaticMarkup(
      <RecentPaymentsCard payments={[]} onBrowsePlans={vi.fn()} />
    );
    expect(emptyHtml).toContain('No Payment Receipts Yet');
    expect(emptyHtml).not.toContain('When you upgrade your plan or purchase credit packs');
    expect(emptyHtml).toContain('Browse Plans');

    // When payments only contain 0-rupee internal quota adjustments
    const quotaHtml = renderToStaticMarkup(
      <RecentPaymentsCard
        payments={[
          {
            orderId: 'tx_quota_1',
            amount: 0,
            currency: 'INR',
            status: 'SUCCESS',
            description: 'Smart Alert slot restored | Credit: smartAlertSlots=+1',
            createdAt: '2026-09-20T10:00:00.000Z',
          },
        ]}
        onBrowsePlans={vi.fn()}
      />
    );
    expect(quotaHtml).toContain('No Payment Receipts Yet');
    expect(quotaHtml).not.toContain('smartAlertSlots=+1');
    expect(quotaHtml).toContain('Browse Plans');
  });

  it('renders single-instance responsive layout with unified table for real invoices', () => {
    const mockInvoices = [
      {
        orderId: 'ord_9001abc',
        amount: 499,
        currency: 'INR',
        status: 'SUCCESS' as const,
        description: 'New_user_Plan_10',
        createdAt: '2026-09-20T10:00:00.000Z',
      },
    ];

    const html = renderToStaticMarkup(
      <RecentPaymentsCard payments={mockInvoices} />
    );

    // Header with title case and count
    expect(html).toContain('Invoices &amp; Receipts');
    expect(html).toContain('Showing last 1 order');

    // Single responsive table
    expect(html).toContain('<table');
    expect(html).toContain('Order Description');

    // Clean human-friendly plan description
    expect(html).toContain('Smart Alert 5-Pack');
    expect(html).toContain('₹499');
    expect(html).toContain('PAID');

    // Action buttons
    expect(html).toContain('Preview');
    expect(html).toContain('Download invoice file for order');
    expect(html).not.toContain('PDF');
  });
}
