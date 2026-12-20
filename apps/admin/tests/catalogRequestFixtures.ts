import { createRequire } from 'node:module';
import type { CatalogRequestItem } from '@esparex/contracts';

const { catalogRequestResponses }: typeof import('@esparex/contracts') = createRequire(import.meta.url)('@esparex/contracts');

export const AUTH_COOKIE = 'admin_token=e2e-admin-token; Path=/; HttpOnly; SameSite=Lax';

export const CLEAR_AUTH_COOKIE = 'admin_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0';

export const buildAdminPayload = () => ({
  success: true,
  data: {
    admin: {
      id: 'admin-1',
      email: 'admin@example.com',
      role: 'super_admin',
      name: 'Test Admin',
      permissions: ['*'],
    },
  },
});

export const catalogRequestItems = [
  {
    id: '65fa29c9d2c1f2e165fa29c1',
    requestType: 'brand',
    categoryId: '65fa29c9d2c1f2e165fa29d1',
    requestedName: 'Acme',
    canonicalName: 'acme',
    slug: 'acme',
    requestedBy: { id: 'u1', firstName: 'A', lastName: 'User', email: 'a@example.com' },
    status: 'pending',
    createdAt: '2026-05-10T00:00:00.000Z',
    updatedAt: '2026-05-10T00:00:00.000Z',
  },
  {
    id: '65fa29c9d2c1f2e165fa29c2',
    requestType: 'model',
    categoryId: '65fa29c9d2c1f2e165fa29d1',
    parentBrandId: '65fa29c9d2c1f2e165fa29e1',
    requestedName: 'Acme One',
    canonicalName: 'acme one',
    slug: 'acme-one',
    requestedBy: { id: 'u2', firstName: 'B', lastName: 'User', email: 'b@example.com' },
    status: 'pending',
    createdAt: '2026-05-10T00:00:00.000Z',
    updatedAt: '2026-05-10T00:00:00.000Z',
  },
] satisfies CatalogRequestItem[];

export const paginated = (items: unknown[]) => ({
  success: true,
  data: { items },
  error: null,
  meta: {
    pagination: {
      page: 1,
      limit: 20,
      total: items.length,
      pages: items.length ? 1 : 0,
      totalPages: items.length ? 1 : 0,
      hasMore: false,
    },
  },
});

export function catalogRequestPage(items: CatalogRequestItem[], path: string) {
  const page = paginated(items);
  return catalogRequestResponses.list.parse({
    ...page,
    meta: { ...page.meta, path, timestamp: new Date().toISOString() },
  });
}

export function bulkRequestSuccess(path: string) {
  return catalogRequestResponses.bulk.parse({
    success: true,
    data: { results: [{ id: catalogRequestItems[0]?.id, status: 'success' }] },
    error: null,
    meta: { path, timestamp: new Date().toISOString() },
  });
}
