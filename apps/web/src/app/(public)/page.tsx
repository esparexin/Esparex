import { listingFetchOptions } from '@/lib/browse/loadPublicBrowsePage';
import { cookies } from "next/headers";
import { getHomeAds } from "@/lib/api/user/listings";
import { FEED_LOCATION_COOKIE_NAME, parseFeedLocationCookie } from "@/lib/location/feedIdentity";
import { isRegionLocationLevel } from "@/lib/location/queryMode";
import { HomeFeed } from "@/components/home/HomeFeed";
import { CategoryBrowser } from "@/components/home/CategoryBrowser";
import { toSafeJsonLd } from "@/lib/seo/jsonLd";
import { buildOrganizationSchema, buildWebSiteSchema } from "@/lib/seo/brandEntitySchema";
import { Container } from "@esparex/ui";
import { AdPlacementSlot } from "@/components/common/AdPlacementSlot";
import { BelowFoldAdSlot } from "@/components/common/BelowFoldAdSlot";
import { HomeLocationAutoPrompt } from "@/components/home/HomeLocationAutoPrompt";
import { withTimeout, getHomeCategories } from './homeFeed';

export { metadata } from './homeMetadata';
export const revalidate = 60;

export default async function Home() {
    // Align the SSR feed with the client's persisted location (if any) so the
    // first paint already shows the localized result set instead of the
    // national default that would be swapped out after hydration.
    const store = await cookies();
    const ssrFeedLocation = parseFeedLocationCookie(
        store.get(FEED_LOCATION_COOKIE_NAME)?.value
    );
    const ssrUseGeoSearch = Boolean(
        ssrFeedLocation &&
            typeof ssrFeedLocation.lat === "number" &&
            typeof ssrFeedLocation.lng === "number" &&
            !isRegionLocationLevel(ssrFeedLocation.level)
    );
    const [categories, initialHomeAds] = await Promise.all([
        withTimeout(getHomeCategories(), 5000, []),
        withTimeout(
            getHomeAds(
                {
                    limit: 12,
                    ...(ssrFeedLocation?.locationId
                        ? { locationId: ssrFeedLocation.locationId }
                        : {}),
                    ...(ssrFeedLocation?.level ? { level: ssrFeedLocation.level } : {}),
                    // Mirrors HomeFeedClient geo radius so SSR and client query the same result set.
                    ...(ssrUseGeoSearch && ssrFeedLocation?.lat !== undefined
                        ? { lat: ssrFeedLocation.lat }
                        : {}),
                    ...(ssrUseGeoSearch && ssrFeedLocation?.lng !== undefined
                        ? { lng: ssrFeedLocation.lng }
                        : {}),
                    ...(ssrUseGeoSearch ? { radiusKm: 50 } : {}),
                },
                { fetchOptions: listingFetchOptions(store) }
            ),
            5000,
            undefined
        ),
    ]);

    return (
        <div className="bg-background text-foreground">
            <HomeLocationAutoPrompt />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: toSafeJsonLd({
                        "@context": "https://schema.org",
                        "@graph": [
                            buildOrganizationSchema(),
                            buildWebSiteSchema(),
                        ],
                    }),
                }}
            />

            {/* Semantic brand-first H1 — always server-rendered for Googlebot and screen readers */}
            <h1 className="sr-only">
                Esparex — India&apos;s Marketplace for Mobile Spare Parts &amp; Tech Repair
            </h1>

            <section data-primary className="isolate flex flex-col [--home-height:calc(100lvh-var(--page-header-offset))] min-h-[var(--home-height)]">
                <CategoryBrowser categories={categories} />

                <Container variant="lg">
                    <AdPlacementSlot placement="homepage_hero_top" />
                </Container>

                <HomeFeed initialData={initialHomeAds} />

                {/* ui-guard-ignore: nested-container Sibling container wrappers for separate ad placement slots */}
                <Container variant="lg">
                    <BelowFoldAdSlot placement="homepage_feed_inline" />
                </Container>
            </section>
        </div>
    );
}
