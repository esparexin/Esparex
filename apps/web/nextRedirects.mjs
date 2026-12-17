export async function redirects() {
    return [
        // ── Host Canonicalization (www -> apex) ──────────────────────────
        {
            source: '/:path*',
            has: [
                {
                    type: 'host',
                    value: 'www.esparex.in',
                },
            ],
            destination: 'https://esparex.in/:path*',
            permanent: true,
        },

        // ── Permanent /account route migrations ─────────────────────────────
        // Tab-specific redirects must come BEFORE the plain catch-all
        {
            source: '/profile',
            destination: '/account/profile',
            permanent: true,
        },
        {
            source: '/profile/settings',
            has: [{ type: 'query', key: 'tab', value: 'plans' }],
            destination: '/account/plans',
            permanent: true,
        },
        {
            source: '/profile/settings',
            has: [{ type: 'query', key: 'tab', value: 'smartalerts' }],
            destination: '/account/alerts',
            permanent: true,
        },
        {
            source: '/profile/settings',
            has: [{ type: 'query', key: 'tab', value: 'business' }],
            destination: '/account/business',
            permanent: true,
        },
        {
            source: '/profile/settings',
            has: [{ type: 'query', key: 'tab', value: 'purchases' }],
            destination: '/account/purchases',
            permanent: true,
        },
        {
            source: '/profile/settings',
            has: [{ type: 'query', key: 'tab', value: 'settings' }],
            destination: '/account/settings',
            permanent: true,
        },
        {
            source: '/profile/settings',
            destination: '/account/settings',
            permanent: true,
        },
        {
            source: '/purchases',
            destination: '/account/purchases',
            permanent: true,
        },
        {
            source: '/plans',
            destination: '/account/plans',
            permanent: true,
        },
        {
            source: '/business/my-business',
            destination: '/account/business',
            permanent: true,
        },
        {
            source: '/business/register',
            destination: '/account/business/apply',
            permanent: true,
        },
        {
            source: '/my-ads',
            destination: '/account/ads?status=live',
            permanent: true,
        },
        {
            source: '/saved-ads',
            destination: '/account/saved',
            permanent: true,
        },
        {
            source: '/account',
            destination: '/account/profile',
            permanent: true,
        },
        {
            source: '/messages',
            destination: '/account/messages',
            permanent: true,
        },
        {
            source: '/messages/:conversationId',
            destination: '/account/messages/:conversationId',
            permanent: true,
        },
        {
            source: '/chat',
            destination: '/account/messages',
            permanent: true,
        },
        {
            source: '/chat/:conversationId',
            destination: '/account/messages/:conversationId',
            permanent: true,
        },
        {
            source: '/my-services',
            destination: '/account/services?status=live',
            permanent: true,
        },
        // Exact /business match only — /business/[slug] continues to work
        {
            source: '/business',
            destination: '/',
            permanent: true,
        },
        // Exact /spare-parts match
        {
            source: '/spare-parts',
            destination: '/search?type=spare_part',
            permanent: true,
        },
        {
            source: '/spare-parts/:slug',
            destination: '/spare-part-listings/:slug',
            permanent: true,
        },
        {
            source: '/browse-services',
            destination: '/search?type=service',
            permanent: true,
        },
        {
            source: '/browse-spare-parts',
            destination: '/search?type=spare_part',
            permanent: true,
        },
        // ── Pre-existing redirects ────────────────────────────────────────
        {
            source: '/ad/:id',
            destination: '/ads/:id',
            permanent: true,
        },
        {
            source: '/browse',
            destination: '/search',
            permanent: true,
        },
        {
            source: '/map-search',
            destination: '/search',
            permanent: true,
        },
        {
            source: '/contact-us',
            destination: '/contact',
            permanent: true,
        },
        {
            source: '/help-center',
            destination: '/faq',
            permanent: true,
        },
        {
            source: '/sitemap',
            destination: '/site-map',
            permanent: true,
        },
    ];
}
