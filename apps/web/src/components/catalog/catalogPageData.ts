import { cookies } from 'next/headers';
import { listingFetchOptions } from '@/lib/browse/loadPublicBrowsePage';
import { cache } from "react";
import { type CatalogSlugEntity, type CatalogSlugRecord } from "@/components/catalog/catalogMetadata";
import { fetchCatalogRecordServer } from "@/lib/api/user/masterData";
import { getAdsPage } from "@/lib/api/user/listings";

const extractId = (value: unknown): string | null => {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }
  if (typeof value === "number") {
    return String(value);
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return extractId(record.id ?? record._id);
  }
  return null;
};

const normalizeCatalogRecord = (
  entity: CatalogSlugEntity,
  payload: unknown
): CatalogSlugRecord | null => {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const record = payload as Record<string, unknown>;
  const id = extractId(record.id ?? record._id);
  const name = typeof record.name === "string" ? record.name.trim() : "";

  if (!id || !name) {
    return null;
  }

  if (entity === "brand") {
    return {
      id,
      name,
      slug: typeof record.slug === "string" ? record.slug.trim() : undefined,
      contextLabel: null,
    };
  }

  const brandRecord =
    record.brandId && typeof record.brandId === "object"
      ? (record.brandId as Record<string, unknown>)
      : null;

  return {
    id,
    name,
    contextLabel:
      brandRecord && typeof brandRecord.name === "string" ? brandRecord.name.trim() : null,
  };
};

export const resolveCatalogRecord = cache(
  async (
    entity: CatalogSlugEntity,
    identifier: string,
    fetchById: boolean
  ): Promise<CatalogSlugRecord | null> => {
    const payload = await fetchCatalogRecordServer(entity, identifier, fetchById);
    return normalizeCatalogRecord(entity, payload);
  }
);

export const resolveCatalogPageData = cache(
  async (entity: CatalogSlugEntity, identifier: string, fetchById: boolean) => {
    const record = await resolveCatalogRecord(entity, identifier, fetchById);
    if (!record) {
      return null;
    }

    const listings = await getAdsPage(
      {
        status: "live",
        page: 1,
        limit: 12,
        ...(entity === "brand" ? { brandId: record.id } : { modelId: record.id }),
      },
      { fetchOptions: listingFetchOptions(await cookies()) }
    );

    return { record, listings };
  }
);
