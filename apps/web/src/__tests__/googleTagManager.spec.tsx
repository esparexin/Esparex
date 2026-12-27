// @vitest-environment jsdom
import React, { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CookieConsentBanner } from "@/components/common/CookieConsentBanner";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const consentKey = "esparex_cookie_consent";
const tags = () => document.querySelectorAll('#google-tag-manager, [src*="googletagmanager.com"]');

describe("Google Tag Manager consent", () => {
    let root: Root;
    const host = document.createElement("div");

    beforeEach(() => {
        vi.stubGlobal("React", React);
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        vi.stubEnv("NEXT_PUBLIC_GTM_ID", " gtm-pht8nbw3 ");
        root = createRoot(host);
    });

    afterEach(() => {
        act(() => root.unmount());
        tags().forEach(tag => tag.remove());
        localStorage.clear();
        vi.restoreAllMocks();
        vi.unstubAllEnvs();
        vi.unstubAllGlobals();
    });

    function mount() {
        act(() => root.render(<StrictMode><CookieConsentBanner /></StrictMode>));
    }

    function choose(label: string) {
        const choice = Array.from(host.querySelectorAll("button"))
            .find(button => (button.getAttribute("aria-label") || button.textContent) === label);
        if (!choice) throw new Error(`Missing consent choice: ${label}`);
        act(() => choice.click());
    }

    it("initializes once after acceptance and stays deduplicated on remount", () => {
        expect(renderToStaticMarkup(<CookieConsentBanner />)).toBe("");
        mount();
        expect(tags()).toHaveLength(0);
        choose("Accept All");
        expect(tags()).toHaveLength(2);
        expect(document.head.querySelector("#google-tag-manager")?.textContent).toContain("gtag('js', new Date())");
        expect(document.head.querySelector('script[src="https://www.googletagmanager.com/gtm.js?id=GTM-PHT8NBW3"]')).toBeTruthy();
        act(() => root.render(null));
        mount();
        expect(tags()).toHaveLength(2);
    });

    it.each(["Essential", "Dismiss cookie banner"])("does not load for %s", label => {
        mount();
        choose(label);
        expect(host.childElementCount).toBe(0);
        expect(tags()).toHaveLength(0);
    });

    it.each(["", "G-12345678", 'GTM-BAD";'])("rejects missing or invalid configuration %s", id => {
        vi.stubEnv("NEXT_PUBLIC_GTM_ID", id);
        localStorage.setItem(consentKey, "accepted");
        mount();
        expect(tags()).toHaveLength(0);
    });

    it("fails closed when storage is unavailable", () => {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
        mount();
        choose("Accept All");
        expect(tags()).toHaveLength(0);
    });
});
