import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { WalletSummaryDTO } from '@esparex/contracts';
import './walletMocks';
import { EntitlementExhaustedShell } from '@/components/user/shared/EntitlementExhaustedShell';
import { CreditLedgerHistoryCard } from '@/components/user/profile/cards/CreditLedgerHistoryCard';
import { PlansTab } from '@/components/user/profile/tabs/PlansTab';
import { ActiveSubscriptionCard } from '@/components/user/profile/cards/ActiveSubscriptionCard';
import { WalletOverviewCard } from '@/components/user/profile/cards/WalletOverviewCard';
import { registerWalletDetails } from './walletDetailCases';

describe('Wallet & Credits UI/UX Architecture', () => {
  it('separates unavailable posting from confirmed exhaustion during a financial hold', () => {
    const props = { onPrimaryAction: vi.fn(), onClose: vi.fn(), onRetry: vi.fn(), loading: false };
    const unavailable = renderToStaticMarkup(<EntitlementExhaustedShell {...props} entitlement={null} />);
    expect(unavailable).toContain('Try again');
    expect(unavailable).not.toContain('No Ad Posting Slots Remaining');
    const held = renderToStaticMarkup(<EntitlementExhaustedShell {...props} entitlement={{
      allowed: false, reason: 'QUOTA_EXHAUSTED', action: 'CONTACT_SUPPORT', limit: 8, used: 8, remaining: 0,
    }} />);
    expect(held).toContain('No Ad Posting Slots Remaining');
    expect(held).not.toContain('Buy Ad Pack');
  });

  it('shows catalog errors independently of a successful wallet response', () => {
    const catalog = { dynamicPlans: [], loadingPlans: false, isError: true, fetchDynamicPlans: vi.fn() };
    const html = renderToStaticMarkup(
      <PlansTab initialTab="BUY_PLANS" dynamicPlans={[]} catalog={catalog} currentPlan="Free" />
    );
    expect(html).toContain('Unable to load plans.');
    expect(html).toContain('Retry');
    expect(html).not.toContain('Plan Categories');
  });

  it('renders single-instance responsive credit history with ad traceability and independent statuses', () => {
    const html = renderToStaticMarkup(<CreditLedgerHistoryCard />);

    // Single-instance responsive table container with responsive column utilities
    expect(html).toContain('<table');
    expect(html).toContain('>Plan<');
    expect(html).not.toContain('>Credit Activity<');
    expect(html).toContain('hidden md:table-cell');
    expect(html).toContain('md:hidden');

    // Human-readable formatted activity
    expect(html).toContain('Spotlight Boost');
    expect(html).toContain('-1 USED');
    expect(html).toContain('+5 ADDED');

    // Ad traceability and link
    expect(html).toContain('/ads/toyota-corolla-2022-hybrid');
    expect(html).toContain('Toyota Corolla 2022 Hybrid');

    // Applied validity and independent spotlight / ad status
    expect(html).toContain('1 day');
    expect(html).toContain('Active');
  });

  it('renders dedicated Credit History tab in PlansTab hub navigation', () => {
    const html = renderToStaticMarkup(
      <PlansTab dynamicPlans={[]} currentPlan="Free" />
    );

    expect(html).toContain('id="tab-overview"');
    expect(html).toContain('Wallet &amp; Balances');
    expect(html).toContain('Available Credits');
    expect(html).not.toContain('Free Starter Plan');
    expect(html).toContain('id="tab-credit-history"');
    expect(html).toContain('My Usage');
    expect(html).toContain('id="tab-invoices"');
    expect(html).not.toContain('id="tab-credit-packs"');
  });

  it('renders purchased plan validity, days left, and expiration warnings in ActiveSubscriptionCard', () => {
    // Active plan with end date
    const activeHtml = renderToStaticMarkup(
      <ActiveSubscriptionCard
        subscription={{
          planId: 'p-1',
          planName: 'More Ads 20-Pack',
          category: 'PRO',
          status: 'ACTIVE',
          startDate: '2026-09-01T00:00:00.000Z',
          endDate: '2028-10-01T00:00:00.000Z',
          daysRemaining: 11,
        }}
        nextMonthlyResetDate="2028-10-01T00:00:00.000Z"
      />
    );

    expect(activeHtml).toContain('More Ads 20-Pack');
    expect(activeHtml).toContain('Active Plan');
    expect(activeHtml).toContain('Purchased:');
    expect(activeHtml).toContain('Valid until:');
    expect(activeHtml).toContain('11 days left');

    // Expired plan returns empty to eliminate noisy banner boxes
    const expiredHtml = renderToStaticMarkup(
      <ActiveSubscriptionCard
        subscription={{
          planId: 'p-2',
          planName: 'Spotlight Booster',
          category: 'PRO',
          status: 'EXPIRED',
          startDate: '2026-08-01T00:00:00.000Z',
          endDate: '2026-09-01T00:00:00.000Z',
          daysRemaining: 0,
        }}
        onBrowsePlans={vi.fn()}
      />
    );

    expect(expiredHtml).toBe('');
  });

  it('renders clean allowance breakdown and view history link in WalletOverviewCard', () => {
    const mockWallet: WalletSummaryDTO = {
      userId: 'u-1',
      monthlyFreeAdsTotal: 5,
      monthlyFreeAdsUsed: 0,
      monthlyFreeAdsRemaining: 5,
      paidAdCredits: 10,
      spotlightCredits: 2,
      topAdCredits: 3,
      smartAlertSlots: 6,
      freeAlertSlotsBase: 2,
      monthlyFreeAlertsUsed: 1,
      paidAlertSlots: 4,
      nextMonthlyResetDate: '2026-10-01T00:00:00.000Z',
    };

    const mockPacks = [
      {
        packId: 'pack-spotlight',
        planName: 'Spotlight Boost Pack',
        entitlementType: 'SPOTLIGHT_HP' as const,
        sourceType: 'PURCHASED_PACK' as const,
        purchaseDate: '2026-09-01T00:00:00.000Z',
        totalGranted: 2,
        consumed: 0,
        remaining: 2,
        status: 'ACTIVE' as const,
        expiresAt: '2026-10-15T00:00:00.000Z',
      },
    ];

    const handleNavigate = vi.fn();

    const html = renderToStaticMarkup(
      <WalletOverviewCard wallet={mockWallet} creditPacks={mockPacks} onNavigateToHistory={handleNavigate} />
    );

    // Section Headings
    expect(html).toContain('Free Plans');
    expect(html).toContain('Purchased Credits');

    // Free Allowances Boxes
    expect(html).toContain('Free Ads');
    expect(html).toContain('5 Available');
    expect(html).toContain('2 monthly, 1 used');

    // Purchased Credits Boxes
    expect(html).toContain('Spotlight');
    expect(html).toContain('2 Credits');
    expect(html).toContain('Top Ad');
    expect(html).toContain('3 Credits');
    expect(html).toContain('More Ads');
    expect(html).toContain('10 Credits');
    expect(html).toContain('4 Active');

    // Active Expiry Tag (SSOT en-IN day-first via formatStableDate)
    expect(html).toContain('Expires 15 Oct 2026');

    // Header & Reset Note
    expect(html).toContain('Available Credits');
    expect(html).not.toContain('Free allowances reset on');
    expect(html).toContain('View My Usage');

    // Redundant text eliminated
    expect(html).not.toContain('Boost Credits');
    expect(html).not.toContain('Monthly quota to publish listings');
    expect(html).not.toContain('Get notified when buyers search your keywords');
    expect(html).not.toContain('Free Monthly: 5 / 5');
  });

  registerWalletDetails();
});
