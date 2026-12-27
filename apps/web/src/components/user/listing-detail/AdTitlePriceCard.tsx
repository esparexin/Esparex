import { shouldDisplayCategoryBadge, isSpotlightAd } from "@/components/user/ad-card/shared";
import { renderDescriptionAttributes } from "./RenderDescriptionAttributes";
import { formatPrice, getListingPricePresentation } from "@/lib/formatters";
import { resolveListingLocationLabel, resolveListingTypeBadge } from "@/lib/listings/listingPresentation";
import type { UserListing } from "@/lib/api/user/listings";
import { Badge, MapPin } from "@esparex/ui";

interface AdTitlePriceCardProps {
    ad: UserListing;
    categoryLabel: string;
}

export function AdTitlePriceCard({
    ad,
    categoryLabel,
}: AdTitlePriceCardProps) {
    const price = getListingPricePresentation(ad);
    const locationLabel = resolveListingLocationLabel(ad.location, "full");
    const isService = ad.listingType === "service";
    const typeLabel = resolveListingTypeBadge(ad)?.label;
    return (
        <div className="space-y-3 pb-4 border-b border-border [overflow-wrap:anywhere]">
            <div className="flex flex-wrap items-center gap-2 text-caption font-semibold">
                {typeLabel && <span className="text-link">{typeLabel}</span>}
                {categoryLabel !== typeLabel && shouldDisplayCategoryBadge(categoryLabel, ad) && (
                    <span className="text-foreground-secondary">{categoryLabel}</span>
                )}
                {isSpotlightAd(ad) && (
                    <Badge className="bg-warning-dark text-white">Spotlight</Badge>
                )}
                {ad.time && <span className="ml-auto font-medium text-foreground-secondary">{ad.time}</span>}
            </div>
            <h1 className="text-h4 md:text-h3 font-bold text-foreground leading-snug tracking-tight">
                {ad.title}
            </h1>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className={price.badge
                    ? "rounded-xl bg-primary/10 px-3 py-1 text-body font-bold text-link"
                    : "text-h2 font-bold tracking-tight text-success-dark dark:text-success tabular-nums"}>
                    {price.label}
                </span>
                {isService && typeof ad.diagnosticFee === "number" && ad.diagnosticFee > 0 && (
                    <span className="text-caption text-foreground-secondary font-medium">
                        +{formatPrice(ad.diagnosticFee)} Diagnostic Fee
                    </span>
                )}
            </div>
            {locationLabel && (
                <div className="flex items-start gap-1.5 text-caption text-foreground-secondary font-medium">
                    <MapPin aria-hidden="true" className="size-4 shrink-0" />
                    <span>{locationLabel}</span>
                </div>
            )}
            {renderDescriptionAttributes(ad)}
        </div>
    );
}
