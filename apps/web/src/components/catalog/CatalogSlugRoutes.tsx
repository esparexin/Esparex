import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CatalogSlugPage } from "@/components/catalog/CatalogSlugPage";
import { buildCatalogSlugMetadata, type CatalogSlugEntity } from "@/components/catalog/catalogMetadata";
import { buildCatalogLinkedBrowseRoute } from "@/lib/publicBrowseRoutes";
import { generateAdSlug, parseSlugIdParam } from "@/lib/slug";
import { resolveCatalogRecord, resolveCatalogPageData } from './catalogPageData';

type CatalogSlugRouteProps = {
  params: Promise<{ slug: string }>;
};

function createCatalogSlugMetadata(entity: CatalogSlugEntity) {
  return async function generateMetadata({
    params,
  }: CatalogSlugRouteProps): Promise<Metadata> {
    const { slug } = await params;
    if (!slug) {
      return {
        title: "Catalog Page | Esparex",
        robots: { index: false, follow: false },
      };
    }

    const parsed = parseSlugIdParam(slug);
    const record = await resolveCatalogRecord(
      entity,
      parsed.identifier || parsed.slug,
      Boolean(parsed.id)
    );

    return record
      ? buildCatalogSlugMetadata(entity, record)
      : {
          title: "Catalog Page Not Found | Esparex",
          robots: { index: false, follow: false },
        };
  };
}

function createCatalogSlugPage(entity: CatalogSlugEntity) {
  return async function CatalogEntityRoute({ params }: CatalogSlugRouteProps) {
    const { slug } = await params;
    if (!slug) {
      notFound();
    }

    const parsed = parseSlugIdParam(slug);
    const pageData = await resolveCatalogPageData(
      entity,
      parsed.identifier || parsed.slug,
      Boolean(parsed.id)
    );

    if (!pageData) {
      notFound();
    }

    const canonicalSlug = pageData.record.slug || generateAdSlug(pageData.record.name);
    const canonicalParam = `${canonicalSlug}-${pageData.record.id}`;
    if (slug !== canonicalParam) {
      permanentRedirect(`/${entity === "brand" ? "brands" : "models"}/${canonicalParam}`);
    }

    const browseHref = buildCatalogLinkedBrowseRoute({
      entity,
      id: pageData.record.id,
    });

    return (
      <CatalogSlugPage
        entity={entity}
        record={pageData.record}
        listings={pageData.listings}
        browseHref={browseHref}
      />
    );
  };
}

export const generateBrandSlugMetadata = createCatalogSlugMetadata("brand");

export const BrandSlugPage = createCatalogSlugPage("brand");

export const generateModelSlugMetadata = createCatalogSlugMetadata("model");

export const ModelSlugPage = createCatalogSlugPage("model");
