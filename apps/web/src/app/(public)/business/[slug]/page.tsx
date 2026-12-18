import { cookies } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { BusinessPublicProfile } from "@/components/business/BusinessPublicProfile";
import { toSafeJsonLd } from "@/lib/seo/jsonLd";
import { generateAdSlug, parseSlugIdParam } from "@/lib/slug";
import { type Props } from './businessMetadata';
import { loadBusinessPageData } from './businessProfileData';

export { generateMetadata } from './businessMetadata';
export default async function BusinessProfilePage({ params }: Props) {
  const { slug: rawParam } = await params;
  const parsed = parseSlugIdParam(rawParam || "");
  if (!parsed.identifier) {
    notFound();
  }

  const cookieHeader = (await cookies()).toString();
  const pageData = await loadBusinessPageData(parsed.identifier, cookieHeader);
  if (!pageData) {
    notFound();
  }

  const businessId = String(pageData.business.id || "");
  const canonicalSlug =
    pageData.business.slug ||
    generateAdSlug(pageData.business.name || "");
  const canonicalParam = `${canonicalSlug}-${businessId}`;

  if (rawParam !== canonicalParam) {
    permanentRedirect(`/business/${canonicalParam}`);
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: pageData.business.name,
    description: pageData.business.description,
    image: pageData.business.logo || pageData.business.images?.[0],
    telephone: pageData.business.mobile,
    url: `https://esparex.in/business/${canonicalParam}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toSafeJsonLd(jsonLd) }}
      />
      <BusinessPublicProfile
        business={pageData.business}
        ads={pageData.ads}
        services={pageData.services}
        spareParts={pageData.spareParts}
        shareUrl={`https://esparex.in/business/${canonicalParam}`}
      />
    </>
  );
}
