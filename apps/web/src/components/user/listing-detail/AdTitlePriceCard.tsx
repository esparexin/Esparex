import { Badge } from "@esparex/ui";
import { formatPrice } from "@/lib/formatters";
import { resolveListingLocationLabel } from "@/lib/listings/listingPresentation";
import { type Ad } from "@/schemas/ad.schema";
import { MapPin, Clock } from "@esparex/ui";

interface AdTitlePriceCardProps {
    ad: Ad;
    categoryLabel: string;
    viewCount?: number;
    variant?: "mobile" | "desktop";
}

export function AdTitlePriceCard({
    ad,
    categoryLabel,
}: AdTitlePriceCardProps) {
    const locationLabel = resolveListingLocationLabel(ad.location, "full");
    const isService = ad.listingType === "service";
    const isSparePart = ad.listingType === "spare_part";
    const isActiveSpotlight = Boolean(ad.isSpotlight);

    return (
        <div className="space-y-3 pb-4 border-b border-border">
            <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
                {/* Category Badge */}
                {categoryLabel && categoryLabel !== "Category" && (
                    <Badge variant="outline" className="flex-shrink-0 font-medium border-border text-foreground-subtle rounded-lg bg-muted px-2.5 py-0.5 text-tiny">
                        {categoryLabel}
                    </Badge>
                )}

                {isActiveSpotlight && (
                    <Badge className="flex-shrink-0 text-caption md:text-tiny font-bold px-2.5 py-0.5 bg-warning-dark text-white rounded-lg md:rounded-full border-none shadow-sm flex items-center gap-1">
                        Spotlight
                    </Badge>
                )}
                {ad.isFeatured && !ad.isSpotlight && !ad.isBoosted && (
                    <Badge className="bg-warning-dark flex-shrink-0 text-caption text-white rounded-lg border-none">
                        Featured
                    </Badge>
                )}
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h1 className="text-body-lg sm:text-h4 md:text-h3 font-bold text-foreground leading-snug tracking-tight">
                    {ad.title || "Ad Title"}
                </h1>
                {ad.id ? (
                    <span className="text-tiny font-mono font-semibold text-foreground-secondary shrink-0">
                        {isService ? "Service" : isSparePart ? "Part" : "Device"} ID: #{String(ad.id).slice(-8)}
                    </span>
                ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                <div className="flex flex-wrap items-baseline gap-2">
                    {isService && typeof ad.priceMin === "number" && typeof ad.priceMax === "number" && ad.priceMin !== ad.priceMax ? (
                        <div className="flex flex-col">
                            <span className="text-h3 md:text-h2 font-bold text-foreground tracking-tight">
                                {formatPrice(ad.priceMin)} – {formatPrice(ad.priceMax)}
                            </span>
                            {typeof ad.diagnosticFee === "number" && ad.diagnosticFee > 0 && (
                                <span className="text-tiny text-foreground-secondary font-medium">
                                    +{formatPrice(ad.diagnosticFee)} Diagnostic Fee
                                </span>
                            )}
                        </div>
                    ) : (
                        <div className="flex flex-col">
                            {isService && typeof ad.priceMin === "number" && (!ad.price || ad.price === 0) ? (
                                <span className="text-h3 md:text-h2 font-bold text-foreground tracking-tight">
                                    {formatPrice(ad.priceMin)}
                                </span>
                            ) : ad.price === 0 ? (
                                <span className="inline-flex items-center gap-1.5 bg-primary/10 border border-primary/20 text-primary rounded-xl px-3 py-1 text-caption font-bold uppercase tracking-wide">
                                    {isService ? "Contact for Quote" : "Free"}
                                </span>
                            ) : (
                                <span className="text-h3 md:text-h2 font-bold text-foreground tracking-tight">
                                    {formatPrice(ad.price)}
                                </span>
                            )}
                            {isService && typeof ad.diagnosticFee === "number" && ad.diagnosticFee > 0 && (
                                <span className="text-tiny text-foreground-secondary font-medium">
                                    +{formatPrice(ad.diagnosticFee)} Diagnostic Fee
                                </span>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-3 text-caption text-foreground-subtle">
                    <div className="flex items-center gap-1 text-foreground-secondary font-medium">
                        <MapPin className="size-[theme(spacing[3.5])] text-foreground-subtle flex-shrink-0" />
                        <span className="truncate max-w-[140px] sm:max-w-[180px]">{locationLabel}</span>
                    </div>
                    <span>•</span>
                    <div className="flex items-center gap-1 text-foreground-secondary font-medium">
                        <Clock className="size-[theme(spacing[3.5])] text-foreground-subtle flex-shrink-0" />
                        <span className="truncate">{ad.time}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
