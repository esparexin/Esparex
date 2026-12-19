import { Timer, Home, Wifi } from "@esparex/ui";
import type { UserListing } from "@/lib/api/user/listings";
import type { ListingStatus } from "@/hooks/useUserListingManagement";
import { ListingItem } from "@/components/user/shared/ListingItem";
import { resolveReadableListingReferenceLabel } from "@/lib/listings/listingPresentation";
import { getListingPricePresentation } from "@/lib/formatters";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import { type ListingActionHandlers, buildLocationMetaBadge, buildTag } from './ListingMeta';

export { type ListingSubTab, SUB_TABS, type ListingActionHandlers } from './ListingMeta';
export function renderAdItem(
  listing: UserListing,
  adsStatus: ListingStatus,
  handlers: ListingActionHandlers
) {
  return (
    <ListingItem
      title={listing.title}
      status={listing.status}
      listingType="ad"
      thumbnail={listing.images?.[0] ?? listing.image}
      priceLabel={getListingPricePresentation(listing).label}
      badgeColor="blue"
      createdAt={listing.createdAt}
      expiresAt={listing.expiresAt}
      views={listing.views}
      likes={listing.likes}
      showStatusBadge={adsStatus !== listing.status}
      editHref={`/edit-ad/${listing.id}`}
      detailHref={buildPublicListingDetailRoute({
        id: listing.id,
        listingType: "ad",
        seoSlug: listing.seoSlug,
        title: listing.title,
      })}
      onDelete={() => handlers.onDelete(listing)}
      onMarkSold={() => handlers.onMarkSoldAd?.(listing)}
      onDeactivate={() => handlers.onDeactivate(listing)}
      onActivate={() => handlers.onActivate(listing)}
      onRenew={() => handlers.onRepostAd?.(listing.id)}
      onBoost={() => handlers.onBoost?.(listing)}
      isSpotlight={((listing.status as string) === "live" || (listing.status as string) === "active") && Boolean(listing.isSpotlight)}
      isBoosted={Boolean(listing.isBoosted)}
    />
  );
}

export function renderServiceItem(
  service: UserListing,
  servicesStatus: ListingStatus,
  handlers: ListingActionHandlers
) {
  return (
    <ListingItem
      title={service.title}
      status={service.status}
      listingType="service"
      thumbnail={service.images?.[0]}
      priceLabel={getListingPricePresentation({ ...service, listingType: "service" }).label}
      badgeColor="violet"
      createdAt={service.createdAt}
      showStatusBadge={servicesStatus !== service.status}
      editHref={`/edit-service/${service.id}`}
      detailHref={buildPublicListingDetailRoute({
        id: service.id,
        listingType: "service",
        seoSlug: service.seoSlug,
        title: service.title,
      })}
      onDelete={() => handlers.onDelete(service)}
      onRenew={() => handlers.onRepostService?.(service.id)}
      onDeactivate={() => handlers.onDeactivate(service)}
      onActivate={() => handlers.onActivate(service)}
      metaBadges={([
        buildLocationMetaBadge(service.location),
        service.onsiteService !== undefined ? {
          label: service.onsiteService ? "On-site" : "Remote",
          icon: service.onsiteService ? <Home className="h-3 w-3" /> : <Wifi className="h-3 w-3" />,
          className: service.onsiteService ? "text-success" : "text-muted-foreground"
        } : null,
        service.turnaroundTime ? { label: service.turnaroundTime, icon: <Timer className="h-3 w-3" /> } : null
      ].filter((v): v is NonNullable<typeof v> => v != null))}
      tags={([
        buildTag(
          resolveReadableListingReferenceLabel(service.category),
          "bg-primary/10 text-foreground border-primary/30"
        ),
        buildTag(resolveReadableListingReferenceLabel(service.brand))
      ].filter((v): v is NonNullable<typeof v> => v != null))}
    />
  );
}

export function renderSpareItem(
  listing: UserListing,
  spareStatus: ListingStatus,
  handlers: ListingActionHandlers
) {
  return (
    <ListingItem
      title={listing.title}
      status={listing.status}
      listingType="spare_part"
      thumbnail={listing.images?.[0]}
      priceLabel={getListingPricePresentation(listing).label}
      badgeColor="teal"
      createdAt={listing.createdAt}
      showStatusBadge={spareStatus !== listing.status}
      editHref={`/edit-spare-part/${listing.id}`}
      detailHref={buildPublicListingDetailRoute({
        id: listing.id,
        listingType: "spare_part",
        seoSlug: listing.seoSlug,
        title: listing.title,
      })}
      onDelete={() => handlers.onDelete(listing)}
      onRenew={() => handlers.onRepostSpare?.(listing.id)}
      onDeactivate={() => handlers.onDeactivate(listing)}
      onActivate={() => handlers.onActivate(listing)}
      onMarkSold={() => handlers.onMarkSoldSpare?.(listing)}
      metaBadges={([
        buildLocationMetaBadge(listing.location)
      ].filter((v): v is NonNullable<typeof v> => v != null))}
    />
  );
}
