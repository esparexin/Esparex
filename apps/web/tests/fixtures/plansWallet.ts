import { createRequire } from 'node:module';
import { sep } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { smokeUser, envelope, fulfillJson } from './authenticatedUserSession';

// Root Playwright loads this fixture as CommonJS, while Web loads it as ESM.
const { plansWalletV1Schema } = createRequire(process.cwd() + sep)('@esparex/contracts') as typeof import('@esparex/contracts');
export async function installPlansWalletMocks(page: Page, free = false) {
  await page.route('**/api/v1/chat/list**', route => fulfillJson(route, envelope([])));
  await page.route('**/api/v1/payments/credits/history**', route => fulfillJson(route, envelope({
    items: [], pagination: { page: 1, limit: 4, total: 0, totalPages: 0, hasMore: false },
  })));

  await page.route('**/api/v1/users/me/wallet', route => fulfillJson(route, envelope({
    adCredits: 15, monthlyFreeAdsUsed: 0, spotlightCredits: 2, smartAlertSlots: 2,
  })));

  // 2. Mock Plans & Wallet Dashboard Facade API response (GET /api/v1/payments/account/plans-wallet)
  await page.route('**/api/v1/payments/account/plans-wallet', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      json: {
        success: true,
        data: plansWalletV1Schema.parse({
          subscription: {
            planId: free ? 'sub_free' : 'sub_pro',
            planName: free ? 'Free Starter Plan' : 'Pro Seller Plan',
            category: free ? 'FREE' : 'PRO',
            status: 'ACTIVE',
            startDate: new Date().toISOString(),
            endDate: null,
          },
          wallet: {
            userId: smokeUser.id,
            monthlyFreeAdsTotal: 5,
            monthlyFreeAdsUsed: 0,
            monthlyFreeAdsRemaining: 5,
            paidAdCredits: 15,
            spotlightCredits: 2,
            topAdCredits: 1,
            smartAlertSlots: 2,
            freeAlertSlotsBase: 2,
            paidAlertSlots: 0,
          },
          recentUsage: [],
          activePromotions: [
            {
              promotionId: 'promo_1',
              entityId: 'ad_101',
              entityTitle: '2021 Hyundai Creta Headlight Assembly',
              type: 'SPOTLIGHT_CAT',
              startsAt: new Date().toISOString(),
              endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
              daysRemaining: 7,
            },
          ],
          creditPacks: [
            {
              packId: 'pack_1001',
              planName: 'More Ads 20-Pack',
              entitlementType: 'AD_POSTING',
              totalGranted: 20,
              consumed: 5,
              remaining: 15,
              sourceType: 'PURCHASED_PACK',
              purchaseDate: new Date().toISOString(),
              expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
              status: 'ACTIVE',
            },
            {
              packId: 'pack_1002',
              planName: 'Spotlight Boost 1-Pack',
              entitlementType: 'SPOTLIGHT_CAT',
              totalGranted: 5,
              consumed: 5,
              remaining: 0,
              sourceType: 'PURCHASED_PACK',
              purchaseDate: new Date().toISOString(),
              expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
              status: 'EXHAUSTED',
            },
          ],
          recentPayments: [
            {
              orderId: 'order_9001',
              description: 'More Ads 20-Pack',
              amount: 499,
              currency: 'INR',
              status: 'SUCCESS',
              createdAt: new Date().toISOString(),
            },
          ],
        }),
      },
    });
  });

  // 3. Mock Available Plans Catalog API response (GET /api/v1/payments/plans)
  await page.route('**/api/v1/payments/plans*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      json: {
        success: true,
        data: [
          {
            id: 'plan_moreads_20',
            name: 'More Ads 20-Pack',
            price: 499,
            type: 'AD_PACK',
            userType: 'normal',
            durationDays: 30,
            isDefault: true,
          },
          {
            id: 'plan_spotlight_5',
            name: 'Spotlight Boost 1-Pack',
            price: 999,
            type: 'SPOTLIGHT',
            userType: 'normal',
            durationDays: 30,
            isDefault: false,
          },
          {
            id: 'plan_biz_starter',
            name: 'Business Enterprise Plan',
            price: 4999,
            type: 'AD_PACK',
            userType: 'business',
            durationDays: 365,
            isDefault: false,
          },
        ],
      },
    });
  });

  // 4. Mock Payment Order Creation API response (POST /api/v1/payments/orders)
  await page.route('**/api/v1/payments/orders', async (route) => {
    const requestPayload = route.request().postDataJSON();
    expect(requestPayload).toHaveProperty('planId');

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      json: {
        success: true,
        data: {
          orderId: 'order_mock_998877',
          transactionId: 'txn_mock_112233',
          amount: 499,
          currency: 'INR',
          keyId: 'rzp_test_key_123456',
          userName: smokeUser.name,
          userEmail: smokeUser.email,
        },
      },
    });
  });
}
