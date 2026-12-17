import { cookies } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { ListingPageClient } from "@/app/(public)/ads/[slug]/ListingPageClient";
import { getListingById, type UserListing } from "@/lib/api/user/listings";
import { toSafeJsonLd } from "@/lib/seo/jsonLd";
import { generateAdSlug, parseListingSlugParam } from "@/lib/slug";
import { type ListingSlugPageProps, type ListingLike, type ListingStructuredData } from './listingMetadata';

export { type ListingSlugPageProps, type ListingStructuredData, type ListingLike, buildListingMetadata } from './listingMetadata';
export { parseListingSlugParam };

interface RenderListingPageOptions {
    params: ListingSlugPageProps["params"];
    canonicalBasePath: "/ads" | "/services" | "/spare-part-listings";
    buildStructuredData: (listing: ListingLike) => ListingStructuredData;
}

export async function renderListingDetailPage({
    params,
    canonicalBasePath,
    buildStructuredData,
}: RenderListingPageOptions) {
    const { slug: rawParam } = await params;
    if (!rawParam) notFound();

    const { id, slug: incomingSlug } = parseListingSlugParam(rawParam);
    if (!id) notFound();

    let listing: UserListing | null = null;
    try {
        const cookieHeader = (await cookies()).toString();
        listing = await getListingById(
            id,
            cookieHeader ? { Cookie: cookieHeader } : undefined,
            { throwOnServerError: true }
        );
    } catch {
        // Fetch failed or threw network exception — trigger 404 handler outside catch block
        listing = null;
    }

    if (!listing) {
        notFound();
    }

    const canonicalSlug = listing.seoSlug || generateAdSlug(listing.title || "");
    if (incomingSlug !== canonicalSlug || String(listing.id) !== String(id)) {
        permanentRedirect(`${canonicalBasePath}/${canonicalSlug}-${listing.id}`);
    }

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: toSafeJsonLd(buildStructuredData(listing)),
                }}
            />
            <ListingPageClient ad={listing} canonicalBasePath={canonicalBasePath} />
        </>
    );
}
