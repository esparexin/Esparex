"use client";
import { ExternalLink, MapPin, Phone, User } from "@esparex/ui";
import Link from "next/link";
import { formatStableNumber } from "@esparex/shared";
import { prepareModerationDetail } from './prepareModerationDetail';

export function renderAdFacts(prepareModerationDetailState: NonNullable<ReturnType<typeof prepareModerationDetail>>) {
    const { ad, locationDisplay, effectiveListingType, presentation } = prepareModerationDetailState;
    if (!ad) return null;
    return (
        <div className="grid grid-cols-1 gap-4 rounded-lg border border-border p-4 sm:grid-cols-2">
            <div className="min-w-0 space-y-2">
                <h3 className="text-body font-semibold text-foreground">{presentation.informationHeader}</h3>
                <div className="truncate text-h4 font-semibold text-foreground" title={ad.title}>{ad.title}</div>
                <p className="text-body text-foreground-secondary whitespace-pre-wrap">{ad.description || "No description"}</p>
                {effectiveListingType === "service" && (<>
                    {typeof ad.diagnosticFee === "number" && (
                        <div className="text-body text-foreground-secondary">
                            <span className="font-semibold">Diagnostic Fee:</span> {ad.currency} {formatStableNumber(ad.diagnosticFee)}
                        </div>
                    )}
                    {ad.included && (
                        <div className="text-body text-foreground-secondary">
                            <span className="font-semibold">Included:</span> {ad.included}
                        </div>
                    )}
                    {ad.excluded && (
                        <div className="text-body text-foreground-secondary">
                            <span className="font-semibold">Excluded:</span> {ad.excluded}
                        </div>
                    )}
                </>)}
                <div className="flex items-start gap-2 text-body text-foreground-secondary">
                    <MapPin size={15} className="mt-0.5" />
                    <span>{locationDisplay}</span>
                </div>
            </div>

            <div className="min-w-0 space-y-2">
                <h3 className="text-body font-semibold text-foreground">Seller Information</h3>
                <div className="flex min-w-0 items-center gap-2 text-body text-foreground-secondary">
                    <User size={14} className="shrink-0" />
                    <span className="truncate">{ad.sellerName || "Unknown seller"}</span>
                    {ad.sellerId && <span className="text-caption text-foreground-tertiary">({ad.sellerId})</span>}
                </div>
                <div className="flex items-center gap-2 text-body text-foreground-secondary">
                    <Phone size={14} />
                    <span>{ad.sellerPhone || "Not available"}</span>
                </div>
                {ad.sellerId && (
                    <Link
                        href={`/users/${encodeURIComponent(ad.sellerId)}`}
                        className="inline-flex items-center gap-1 text-body font-medium text-primary hover:underline"
                    >
                        View Seller Profile <ExternalLink size={14} />
                    </Link>
                )}
            </div>
        </div>
    );
}
