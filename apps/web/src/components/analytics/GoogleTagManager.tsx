import Script from 'next/script';

const GTM_CONTAINER_ID_PATTERN = /^GTM-[A-Z0-9]+$/i;

/**
 * Validates and normalizes a Google Tag Manager container ID from environment configuration.
 */
function resolveGtmContainerId(rawId = process.env.NEXT_PUBLIC_GTM_ID): string | null {
    const trimmed = rawId?.trim();
    if (!trimmed || !GTM_CONTAINER_ID_PATTERN.test(trimmed)) {
        return null;
    }
    return trimmed.toUpperCase();
}

/**
 * Loads Google Tag Manager asynchronously after hydration when NEXT_PUBLIC_GTM_ID is configured.
 */
export function GoogleTagManager({ containerId }: { containerId?: string } = {}) {
    const gtmId = resolveGtmContainerId(containerId ?? process.env.NEXT_PUBLIC_GTM_ID);
    if (!gtmId) {
        return null;
    }

    const bootstrapScript = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`;

    return (
        <Script id="google-tag-manager" strategy="afterInteractive">
            {bootstrapScript}
        </Script>
    );
}

/**
 * Renders the Google Tag Manager noscript fallback iframe at the top of <body>.
 */
export function GoogleTagManagerNoscript({ containerId }: { containerId?: string } = {}) {
    const gtmId = resolveGtmContainerId(containerId ?? process.env.NEXT_PUBLIC_GTM_ID);
    if (!gtmId) {
        return null;
    }

    return (
        <noscript>
            <iframe
                src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
                title="Google Tag Manager"
                height="0"
                width="0"
                className="hidden invisible"
            />
        </noscript>
    );
}
