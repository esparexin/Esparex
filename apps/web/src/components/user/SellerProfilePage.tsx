"use client";
import { SellerIdentityPanel } from "./shared/SellerIdentityPanel";
import { Breadcrumbs } from "./Breadcrumbs";
import { Container } from "@esparex/ui";
import { gridCardLayout } from "./ad-card/AdCardSkeleton";
import { AdCardGrid } from "@/components/user/ad-card";
import { type UserListing as Ad } from "@/lib/api/user/listings";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import { SafeImage } from "@/components/common/SafeImage";
import { useSellerProfilePageModel } from './useSellerProfilePageModel';

const buildAdHref = (ad: Ad): string => {
    return buildPublicListingDetailRoute({
        id: ad.id,
        listingType: ad.listingType,
        seoSlug: ad.seoSlug,
        title: ad.title,
    });
};

export function SellerProfilePage(...args: Parameters<typeof useSellerProfilePageModel>) {
    const sellerProfilePageModelState = useSellerProfilePageModel(...args);
    const { profile, sellerName, joinDate, initials, locationLabel, ads } = sellerProfilePageModelState;

    return (
        <Container variant="lg" className="flex flex-col gap-3 py-3 sm:gap-4 sm:pb-6">
            <Breadcrumbs className="hidden sm:block" items={[{ label: "Home", href: "/" }, { label: "Sellers" }, { label: sellerName }]} />
            <SellerIdentityPanel
                name={sellerName}
                profile={{
                    share: { title: `${sellerName} on Esparex` },
                    label: "Share seller profile",
                    verification: profile.user.isVerified ? "Verified Seller" : undefined,
                }}
                avatar={profile.user.profilePhoto
                    ? <SafeImage src={profile.user.profilePhoto} alt="" fill className="object-cover" sizes="64px" />
                    : <span aria-hidden="true">{initials}</span>}
                subtitle={locationLabel && <p>{locationLabel}</p>}
                meta={joinDate && <p className="text-caption">Member since {joinDate}</p>}
            />
            <section id="seller-active-listings" className="space-y-3 border-t border-border pt-3">
                <h2 className="text-body-lg font-semibold text-foreground">
                    Active listings <span className="text-body font-medium text-foreground-secondary">({ads.length})</span>
                </h2>
                {ads.length === 0 ? (
                    <p className="py-4 text-body text-foreground-secondary">No active listings right now.</p>
                ) : (
                    <div className={gridCardLayout.grid}>
                        {ads.map((ad, index) => (
                            <AdCardGrid
                                key={String(ad.id)}
                                ad={ad}
                                href={buildAdHref(ad)}
                                priority={index < 4}
                                showBusinessBadge={false}
                            />
                        ))}
                    </div>
                )}
            </section>
        </Container>
    );
}
