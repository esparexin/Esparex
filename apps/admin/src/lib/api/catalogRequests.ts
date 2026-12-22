import { adminFetch } from '@/lib/api/adminClient';
import { ADMIN_ROUTES } from '@/lib/api/routes';
import { buildQueryString } from '@/lib/api/queryParams';

import { catalogRequestResponses } from '@esparex/contracts';
import type { z } from 'zod';
import type {
    CatalogRequestListFilters, approveCatalogRequestSchema,
    rejectCatalogRequestSchema, markCatalogRequestDuplicateSchema, bulkCatalogRequestIdsSchema,
    bulkRejectCatalogRequestSchema, bulkMarkCatalogRequestDuplicateSchema,
} from '@esparex/contracts';

export type { CatalogRequestItem } from '@esparex/contracts';

export async function listAdminCatalogRequests(filters: CatalogRequestListFilters, options?: { signal?: AbortSignal }) {
    const query = buildQueryString(filters);
    const suffix = query ? `?${query}` : '';
    return catalogRequestResponses.list.parse(await adminFetch(
        `${ADMIN_ROUTES.CATALOG_REQUESTS}${suffix}`, options
    ));
}

export async function approveAdminCatalogRequest(id: string, payload?: z.input<typeof approveCatalogRequestSchema>) {
    return catalogRequestResponses.approve.parse(await adminFetch(ADMIN_ROUTES.CATALOG_REQUEST_APPROVE(id), {
        method: 'POST',
        body: payload ?? {},
    }));
}

export async function rejectAdminCatalogRequest(id: string, payload: z.input<typeof rejectCatalogRequestSchema>) {
    return catalogRequestResponses.reject.parse(await adminFetch(ADMIN_ROUTES.CATALOG_REQUEST_REJECT(id), {
        method: 'POST',
        body: payload,
    }));
}

export async function markAdminCatalogRequestDuplicate(id: string, payload: z.input<typeof markCatalogRequestDuplicateSchema>) {
    return catalogRequestResponses.merge.parse(await adminFetch(ADMIN_ROUTES.CATALOG_REQUEST_MARK_DUPLICATE(id), {
        method: 'POST',
        body: payload,
    }));
}

export async function deleteAdminCatalogRequest(id: string) {
    return catalogRequestResponses.delete.parse(await adminFetch(ADMIN_ROUTES.CATALOG_REQUEST_BY_ID(id), {
        method: 'DELETE',
    }));
}

export async function bulkDeleteAdminCatalogRequests(payload: z.input<typeof bulkCatalogRequestIdsSchema>) {
    return catalogRequestResponses.bulkDelete.parse(await adminFetch(
        ADMIN_ROUTES.CATALOG_REQUEST_BULK_DELETE,
        {
            method: 'POST',
            body: payload,
        }
    ));
}

export async function bulkRejectAdminCatalogRequests(payload: z.input<typeof bulkRejectCatalogRequestSchema>) {
    return catalogRequestResponses.bulk.parse(await adminFetch(
        ADMIN_ROUTES.CATALOG_REQUEST_BULK_REJECT,
        {
            method: 'POST',
            body: payload,
        }
    ));
}

export async function bulkMarkAdminCatalogRequestsDuplicate(payload: z.input<typeof bulkMarkCatalogRequestDuplicateSchema>) {
    return catalogRequestResponses.bulk.parse(await adminFetch(
        ADMIN_ROUTES.CATALOG_REQUEST_BULK_MARK_DUPLICATE,
        {
            method: 'POST',
            body: payload,
        }
    ));
}
