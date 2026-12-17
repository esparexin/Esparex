import { vi } from 'vitest';

// Mock useCreditLedgerHistory
vi.mock('@/hooks/useCreditLedgerHistory', () => ({
  useCreditLedgerHistory: () => ({
    data: {
      items: [
        {
          transactionId: 'tx-1',
          type: 'DEBIT',
          creditPool: 'PURCHASED',
          amount: 1,
          entitlementType: 'SPOTLIGHT_HP',
          reason: 'Applied Spotlight to ad 60d5ec49f1b2c8a1e8c9a001',
          createdAt: '2026-09-20T10:00:00.000Z',
          listingId: '60d5ec49f1b2c8a1e8c9a001',
          adTitle: 'Toyota Corolla 2022 Hybrid',
          adSlug: 'toyota-corolla-2022-hybrid',
          adStatus: 'ACTIVE',
          validityText: '1 day',
          spotlightStatus: 'ACTIVE',
        },
        {
          transactionId: 'tx-2',
          type: 'CREDIT',
          creditPool: 'FREE_ALLOWANCE',
          amount: 5,
          entitlementType: 'AD_POSTING',
          reason: 'Monthly plan renewal',
          createdAt: '2026-09-01T00:00:00.000Z',
        },
      ],
      pagination: {
        page: 1,
        limit: 10,
        total: 2,
        totalPages: 1,
      },
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock('@/hooks/usePlansWalletDashboard', () => ({
  usePlansWalletDashboard: () => ({
    dashboardData: {
      subscription: null,
      wallet: { balance: 10, totalEarned: 10, totalSpent: 0 },
      activePromotions: [],
      creditPacks: [],
      recentPayments: [],
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));
