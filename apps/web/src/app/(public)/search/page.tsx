import { loadPublicBrowsePage } from '@/lib/browse/loadPublicBrowsePage';
import { Suspense } from 'react';
import { BrowseAds } from '@/components/user/BrowseAds';
import { AdCardSkeleton } from "@/components/user/ad-card/AdCardSkeleton";
import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { toCanonicalUrl } from "@/lib/seo/canonicalHost";
import { buildPublicBrowseRoute, normalizePublicBrowseType, parsePublicBrowseParams } from "@/lib/publicBrowseRoutes";

export const revalidate = 60;

function SearchPageFallback() {
    return (
        <div className="container mx-auto px-4 py-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {Array.from({ length: 8 }).map((_, i) => (
                    <AdCardSkeleton key={i} />
                ))}
            </div>
        </div>
    );
}

export async function generateMetadata(
    props: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }
): Promise<Metadata> {
    const searchParams = await props.searchParams;
    const parsed = parsePublicBrowseParams(searchParams);

    const titleMap: Record<string, string> = {
        all: 'Buy Used Electronics, Spare Parts & Repair Services Online India',
        ad: 'Buy Used Electronics Online India',
        service: 'Repair Services Near Me',
        spare_part: 'Buy Mobile Spare Parts Online India',
    };
    const titleDefault = 'Buy Used Electronics & Spare Parts Online India';

    const canonicalPath = parsed.type === 'all' || parsed.type === 'ad'
        ? '/search'
        : `/search?type=${parsed.type}`;

    return {
        title: titleMap[parsed.type] ?? titleDefault,
        description: 'Browse thousands of mobile spare parts, used phones, laptops and repair services across India on Esparex.',
        alternates: {
            canonical: toCanonicalUrl(canonicalPath),
        },
        robots: { index: false, follow: true },
    };
}

export default async function SearchPage(props: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
    const searchParams = await props.searchParams;
    const parsed = parsePublicBrowseParams(searchParams);
    const rawType = Array.isArray(searchParams.type) ? searchParams.type[0] : searchParams.type;
    const normalizedType = normalizePublicBrowseType(rawType);
    if (typeof rawType === "string" && rawType.trim().length > 0 && rawType !== normalizedType) {
        redirect(buildPublicBrowseRoute(parsed));
    }

    const { initialCategories, initialResults } = await loadPublicBrowsePage(parsed, 'search');

    const h1Map: Record<string, string> = {
        service: 'Find Mobile Repair Services Near You',
        spare_part: 'Buy Mobile Spare Parts Online India',
    };
    const h1Default = 'Buy Used Electronics & Spare Parts Online India';

    return (
        <>
            {/* Server-rendered H1 — always visible to Googlebot before hydration */}
            <h1 className="sr-only">{h1Map[parsed.type] ?? h1Default}</h1>
            <Suspense fallback={<SearchPageFallback />}>
                <BrowseAds
                    browseType={parsed.type}
                    initialCategory={parsed.categoryId ?? parsed.category}
                    initialSearchQuery={parsed.q}
                    initialResults={initialResults}
                    initialCategories={initialCategories}
                />
            </Suspense>
        </>
    );
}
