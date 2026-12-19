"use client";

import Link from "next/link";

import { AdCardGrid } from "@/components/user/ad-card";
import { Button, EmptyState } from "@esparex/ui";
import type { ListingPageResult } from "@/lib/api/user/listings";
import {
  ENTITY_CONFIG,
  type CatalogSlugEntity,
  type CatalogSlugRecord,
} from "./catalogMetadata";


interface CatalogSlugPageProps {
  entity: CatalogSlugEntity;
  record: CatalogSlugRecord;
  listings: ListingPageResult;
  browseHref: string;
}

export function CatalogSlugPage({
  entity,
  record,
  listings,
  browseHref,
}: CatalogSlugPageProps) {
  const config = ENTITY_CONFIG[entity];
  const items = listings.data;
  const total = listings.pagination.total ?? items.length;

  return (
    <div className="min-h-screen bg-background">
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:py-8 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-2">
            <h1 className="text-h3 font-bold tracking-tight text-foreground sm:text-h2">
              {config.heading(record.name)}
            </h1>
            <p className="text-body leading-relaxed text-foreground-secondary">
              {config.description(record.name, record.contextLabel)}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button asChild className="min-h-11 rounded-xl px-5">
                <Link href={browseHref}>{config.browseLabel}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        {listings.failed ? (
          <p role="alert" className="text-body text-destructive">Couldn’t load featured listings. Try browsing all listings above.</p>
        ) : items.length > 0 ? (
          <div className="space-y-3">
            <h2 className="text-body-lg font-semibold text-foreground">
              {total > items.length ? `Showing ${items.length} of ${total} listings` : "Live listings"}
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((listing, index) => (
                <AdCardGrid key={String(listing.id)} ad={listing} priority={index < 4} />
              ))}
            </div>
          </div>
        ) : (
          <EmptyState
            title="No live listings yet"
            description="Check back later for new listings."
          />
        )}
      </section>
    </div>
  );
}
