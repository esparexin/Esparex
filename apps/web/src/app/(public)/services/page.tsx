import { loadPublicBrowsePage } from '@/lib/browse/loadPublicBrowsePage';
import { Suspense } from 'react';
import { Metadata } from 'next';
import { BrowseAds } from '@/components/user/BrowseAds';
import { AdCardSkeleton } from '@/components/user/ad-card/AdCardSkeleton';
import { toCanonicalUrl } from '@/lib/seo/canonicalHost';
import { parsePublicBrowseParams } from '@/lib/publicBrowseRoutes';

export const revalidate = 60;

export const metadata: Metadata = {
    title: 'Mobile & Electronics Repair Services Near You | Esparex',
    description: 'Find trusted local repair services for smartphones, laptops, tablets, and electronics across India on Esparex. Verified technicians and transparent pricing.',
    alternates: {
        canonical: toCanonicalUrl('/services'),
    },
    robots: {
        index: true,
        follow: true,
    },
    openGraph: {
        title: 'Mobile & Electronics Repair Services Near You | Esparex',
        description: 'Find trusted local repair services for smartphones, laptops, tablets, and electronics across India on Esparex.',
        url: toCanonicalUrl('/services'),
        siteName: 'Esparex',
        images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Esparex Repair Services' }],
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Mobile & Electronics Repair Services Near You | Esparex',
        description: 'Find trusted local repair services for smartphones, laptops, tablets, and electronics across India on Esparex.',
        images: ['/og-image.png'],
    },
};

function ServicesPageFallback() {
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

export default async function ServicesPage(props: {
    searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const rawSearchParams = props.searchParams ? await props.searchParams : {};
    const parsed = parsePublicBrowseParams(rawSearchParams);

    const { initialCategories, initialResults } = await loadPublicBrowsePage(parsed, 'services');

    return (
        <>
            {/* Server-rendered H1 — always visible to Googlebot before hydration */}
            <h1 className="sr-only">Mobile &amp; Electronics Repair Services Near You — Esparex</h1>
            <Suspense fallback={<ServicesPageFallback />}>
                <BrowseAds
                    browseType="service"
                    initialCategory={parsed.categoryId ?? parsed.category}
                    initialSearchQuery={parsed.q}
                    initialResults={initialResults}
                    initialCategories={initialCategories}
                />
            </Suspense>
        </>
    );
}
