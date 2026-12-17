"use client";
import Link from "next/link";
import { SafeImage } from "@/components/common/SafeImage";
import { cn } from "@/lib/utils";
import { DEFAULT_IMAGE_PLACEHOLDER, toSafeImageSrc } from "@/lib/image/imageUrl";
import { ListingItemActions } from "./listing-item/ListingItemActions";
import { ListingItemMeta, type MetaBadge, type Tag } from "./listing-item/ListingItemMeta";
import { prepareListingItemView } from './prepareListingItemView';

export type { MetaBadge, Tag };

export function ListingItem(...args: Parameters<typeof prepareListingItemView>) {
    const prepareListingItemViewState = prepareListingItemView(...args);
    const {
        title, status, thumbnail, priceLabel, priceClassName, rejectionReason, createdAt, expiresAt,
        editHref, detailHref, onDelete, onRenew, onDeactivate, onActivate, onMarkSold, onBoost,
        isSpotlight, metaBadges, tags, priority, showStatusBadge, className, isActive, showEdit,
        showDeactivate, showActivate, showMarkSold, showRenew, showBoost, showDelete, hasOverflowItems,
        totalViews, showExpiry, showCreated,
    } = prepareListingItemViewState;

  return (
    <div
      className={cn(
        "relative group flex gap-3 py-3.5",
        "md:gap-4 md:py-4",
        "border-b border-border last:border-b-0 bg-transparent",
        className
      )}
    >
      {/* ── ZONE 1: Thumbnail (62px / 68px) ── */}
      <div className="shrink-0 self-center">
        <div
          className={cn(
            "relative w-[62px] h-[62px]",
            "md:w-[68px] md:h-[68px]",
            "rounded-lg overflow-hidden bg-muted border border-border group-hover:opacity-90 transition-opacity"
          )}
        >
          <SafeImage
            src={toSafeImageSrc(thumbnail, DEFAULT_IMAGE_PLACEHOLDER)}
            alt={title}
            fill
            priority={priority}
            unoptimized
            className="object-cover"
            sizes="(max-width: 768px) 62px, 68px"
          />
        </div>
      </div>

      {/* ── ZONE 2: Content (Title, Price, Meta) ── */}
      <div className="flex-1 min-w-0 self-center flex flex-col gap-1.5">
        {detailHref ? (
          <Link
            href={detailHref}
            className="min-w-0 hover:text-primary transition-colors cursor-pointer after:absolute after:inset-0 after:content-[''] after:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm"
          >
            <h3 className="text-body font-semibold text-foreground leading-normal line-clamp-1">
              {title}
            </h3>
          </Link>
        ) : (
          <h3 className="text-body font-semibold text-foreground leading-normal line-clamp-1">
            {title}
          </h3>
        )}

        <p
          className={cn(
            "text-body font-semibold md:text-h4 md:font-bold leading-normal",
            priceClassName || "text-success-dark font-bold"
          )}
        >
          {priceLabel}
        </p>

        <ListingItemMeta
          status={status}
          rejectionReason={rejectionReason}
          totalViews={totalViews}
          showExpiry={showExpiry}
          expiresAt={expiresAt}
          showCreated={showCreated}
          createdAt={createdAt}
          metaBadges={metaBadges}
          tags={tags}
        />
      </div>

      {/* ── ZONE 3: Actions ── */}
      <div className="relative z-20 shrink-0">
        <ListingItemActions
          status={status}
          title={title}
          detailHref={detailHref}
          editHref={editHref}
          showStatusBadge={showStatusBadge}
          showEdit={showEdit}
          showDeactivate={showDeactivate}
          showActivate={showActivate}
          showMarkSold={showMarkSold}
          showRenew={showRenew}
          showBoost={showBoost}
          showDelete={showDelete}
          hasOverflowItems={hasOverflowItems}
          isSpotlight={isSpotlight}
          isActive={isActive}
          onDelete={onDelete}
          onRenew={onRenew}
          onDeactivate={onDeactivate}
          onActivate={onActivate}
          onMarkSold={onMarkSold}
          onBoost={onBoost}
        />
      </div>
    </div>
  );
}
