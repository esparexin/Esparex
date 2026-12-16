export async function installForensicRoutes({ page }: { page: import('@playwright/test').Page }) {
    // Universal catch-all mock for /api/v1 to prevent Node proxy errors
    await page.route('**/api/v1/**', async (route) => {
        const url = route.request().url();

        if (url.includes('/auth/me')) {
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    success: true,
                    user: {
                        id: 'usr_audit_test',
                        mobile: '9876543210',
                        name: 'Audit Tester',
                        role: 'user',
                        status: 'live',
                        isPhoneVerified: true,
                        isVerified: true,
                    },
                }),
            });
        }

        if (url.includes('/catalog/categories') || url.includes('/categories')) {
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    success: true,
                    data: [
                        { id: 'cat_mobile', name: 'Mobile Phones', slug: 'mobiles' },
                        { id: 'cat_laptop', name: 'Laptops', slug: 'laptops' },
                    ],
                }),
            });
        }

        if (url.includes('/listings/home')) {
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    success: true,
                    data: [],
                    pagination: { total: 0, hasMore: false },
                }),
            });
        }

        if (url.includes('/listings')) {
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    success: true,
                    data: [
                        {
                            id: 'ad_1',
                            title: 'iPhone 13 128GB Midnight',
                            price: 35000,
                            category: 'Mobile Phones',
                            categoryId: 'cat_mobile',
                            listingType: 'ad',
                            status: 'live',
                            images: ['/images/placeholder.png'],
                            createdAt: new Date().toISOString(),
                        },
                    ],
                    pagination: { total: 1, page: 1, limit: 20, hasMore: false },
                }),
            });
        }

        if (url.includes('/notifications')) {
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ success: true, notifications: [], unreadCount: 0 }),
            });
        }

        return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ success: true, data: [] }),
        });
    });
}
