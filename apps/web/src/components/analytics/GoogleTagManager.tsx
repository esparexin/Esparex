"use client";

import { useEffect } from "react";

export function GoogleTagManager() {
    useEffect(() => {
        const containerId = process.env.NEXT_PUBLIC_GTM_ID?.trim().toUpperCase();
        if (!containerId || !/^GTM-[A-Z0-9]+$/.test(containerId)) return;
        if (document.getElementById("google-tag-manager")) return;

        // Initialize once per document, including Strict Mode and route remounts.
        const bootstrap = document.createElement("script");
        bootstrap.id = "google-tag-manager";
        bootstrap.textContent = [
            "window.dataLayer = window.dataLayer || [];",
            "function gtag(){dataLayer.push(arguments);}",
            "gtag('js', new Date());",
            "window.dataLayer.push({'gtm.start': Date.now(), event: 'gtm.js'});",
        ].join("");

        const loader = document.createElement("script");
        loader.async = true;
        loader.src = `https://www.googletagmanager.com/gtm.js?id=${containerId}`;
        document.head.append(bootstrap, loader);
    }, []);

    return null;
}
