import type { Metadata, ResolvingMetadata } from "next";
import { cookies } from "next/headers";
import { toCanonicalUrl } from "@/lib/seo/canonicalHost";
import { generateAdSlug, parseSlugIdParam } from "@/lib/slug";
import { loadBusinessOnly } from './businessProfileData';

export type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { slug: rawParam } = await params;
  const parsed = parseSlugIdParam(rawParam || "");
  const cookieHeader = (await cookies()).toString();
  const business = await loadBusinessOnly(parsed.identifier, cookieHeader);

  if (!business) {
    return {
      title: "Business Not Found | Esparex",
      description: "The requested business profile could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const previousImages = (await parent).openGraph?.images || [];
  const mainImage = business.logo || business.images?.[0] || null;
  const businessId = String(business.id || "");
  const canonicalSlug = business.slug || generateAdSlug(business.name || "");

  return {
    title: `${business.name || "Business Profile"} | Esparex`,
    description:
      business.description?.substring(0, 150) ||
      `Check out ${business.name} on Esparex`,
    alternates: {
      canonical: toCanonicalUrl(`/business/${canonicalSlug}-${businessId}`),
    },
    openGraph: {
      title: `${business.name} | Esparex`,
      description: business.description?.substring(0, 200),
      images: mainImage ? [mainImage, ...previousImages] : previousImages,
    },
  };
}
