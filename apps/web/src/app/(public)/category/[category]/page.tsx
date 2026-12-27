import { cookies } from 'next/headers';
import { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';

import { getCanonicalCategorySlug } from '@/lib/seo/canonicalSlugs';
import { toCanonicalUrl } from '@/lib/seo/canonicalHost';
import { resolveBrowseCategorySelection } from '@/lib/browse/browseFilterNormalization';
import { getAdsPage } from "@/lib/api/user/listings";
import { listingFetchOptions, loadBrowseCategories } from '@/lib/browse/loadPublicBrowsePage';
import { ClientCategoryWrapper } from './ClientCategoryWrapper';

type Props = {
    params: Promise<{ category: string }>
}

export async function generateMetadata(
    { params }: Props
): Promise<Metadata> {
    const { category } = await params;

    // SEO: Enforce Canonical for Metadata
    const canonical = getCanonicalCategorySlug(category || "");
    const formattedCategory = canonical.charAt(0).toUpperCase() + canonical.slice(1).replace(/-/g, ' ');

    return {
        title: formattedCategory,
        description: `Browse ${formattedCategory} on Esparex. Find the best deals on used electronics and spare parts.`,
        alternates: {
            canonical: toCanonicalUrl(`/category/${canonical}`),
        },
    };
}

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
    return [];
}

export default async function CategoryRoute({ params }: Props) {
    const { category } = await params;

    if (!category) {
        notFound();
    }

    const normalized = category.toLowerCase().trim();
    const canonical = getCanonicalCategorySlug(normalized);

    if (canonical !== normalized) {
        permanentRedirect(`/category/${canonical}`);
    }

    const initialCategories = await loadBrowseCategories();
    const resolvedCategory = resolveBrowseCategorySelection(canonical, initialCategories);
    const initialResults = await getAdsPage(
        {
            status: 'live',
            page: 1,
            limit: 20,
            category: canonical,
            ...(resolvedCategory.categoryId ? { categoryId: resolvedCategory.categoryId } : {}),
        },
        { fetchOptions: listingFetchOptions(await cookies()) }
    );


    return (
        <ClientCategoryWrapper
            category={canonical}
            initialResults={initialResults}
            initialCategories={initialCategories}
        />
    );
}
