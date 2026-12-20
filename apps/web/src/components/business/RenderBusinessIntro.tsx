"use client";
import { Building2, Star } from "@esparex/ui";
import { SafeImage } from "@/components/common/SafeImage";
import { SellerIdentityPanel } from "../user/shared/SellerIdentityPanel";
import type { useBusinessHeader } from "./useBusinessHeader";

export function renderBusinessIntro(state: ReturnType<typeof useBusinessHeader>) {
    const { business, locationLabel, primaryBusinessType, rawLogo, hasValidLogo, shareUrl } = state;
    return (
        <SellerIdentityPanel
            name={business.name}
            profile={{
                label: "Share Store",
                share: { title: business.name, text: business.tagline || business.description || business.name, url: shareUrl },
                verification: business.isVerified ? "Verified Partner" : undefined,
            }}
            avatar={hasValidLogo && rawLogo
                ? <SafeImage src={rawLogo} alt="" fill sizes="64px" className="object-cover" />
                : <Building2 aria-hidden="true" className="size-7" />}
            subtitle={business.tagline ? <p>{business.tagline}</p> :
                primaryBusinessType && <p className="capitalize">{primaryBusinessType}</p>}
            meta={
                <div className="flex flex-wrap items-center gap-x-2 text-caption">
                    {locationLabel && <span>{locationLabel}</span>}
                    {business.rating ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                            <Star aria-hidden="true" className="size-3 fill-warning text-warning" />
                            <span className="sr-only">Rating </span>{business.rating.toFixed(1)}
                        </span>
                    ) : null}
                </div>
            }
        />
    );
}
