import { Metadata } from "next";
import { toCanonicalUrl } from "@/lib/seo/canonicalHost";

export const metadata: Metadata = {
    title: {
        absolute: "Esparex — India's Marketplace for Mobile Spare Parts & Tech Repair",
    },
    description: "India's marketplace for mobile spare parts, used phones, laptops, tablets and repair services. Buy and sell electronics online across India — free to post.",
    alternates: {
        canonical: toCanonicalUrl('/'),
    },
    openGraph: {
        title: "Esparex — India's Marketplace for Mobile Spare Parts & Tech Repair",
        description: "India's marketplace for mobile spare parts, used phones, laptops, tablets and repair services.",
        url: toCanonicalUrl('/'),
        siteName: "Esparex",
        images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Esparex — Buy & Sell Spare Parts" }],
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Esparex — India's Marketplace for Mobile Spare Parts & Tech Repair",
        description: "India's marketplace for mobile spare parts, used phones, laptops, tablets and repair services.",
        images: ["/og-image.png"],
    },
};
