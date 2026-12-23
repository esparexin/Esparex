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
 * Renders Google Tag Manager / Google Tag scripts inside <head> so crawlers and browsers detect them immediately.
 */
export function GoogleTagManager({ containerId }: { containerId?: string } = {}) {
    const gtmId = resolveGtmContainerId(containerId ?? process.env.NEXT_PUBLIC_GTM_ID);
    if (!gtmId) {
        return null;
    }

    const initScript = [
        'window.dataLayer = window.dataLayer || [];',
        'function gtag(){dataLayer.push(arguments);}',
        "gtag('js', new Date());",
        "window.dataLayer.push({'gtm.start': new Date().getTime(), event: 'gtm.js'});",
    ].join('');

    return (
        <>
            <script async src={`https://www.googletagmanager.com/gtm.js?id=${gtmId}`} />
            <script id="google-tag-manager" dangerouslySetInnerHTML={{ __html: initScript }} />
        </>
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
