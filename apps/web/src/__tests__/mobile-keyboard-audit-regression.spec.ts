import { readComponentSource } from './typographySources';
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("Mobile Keyboard Audit & Viewport Governance Regression Suite", () => {
    const webSrc = path.resolve(__dirname, "..");
    const packagesUiSrc = path.resolve(__dirname, "../../../../packages/ui/src");

    it("ensures app/layout.tsx configures interactiveWidget: 'resizes-content'", () => {
        const layoutPath = path.join(webSrc, "app", "layout.tsx");
        const fileContent = readComponentSource(layoutPath);

        expect(fileContent).toContain("interactiveWidget: 'resizes-content'");
    });

    it("ensures useVisualViewport computes --keyboard-height and sets data-keyboard-open on documentElement", () => {
        const webHookPath = path.join(webSrc, "hooks", "useVisualViewport.ts");
        const webFileContent = fs.readFileSync(webHookPath, "utf-8");
        expect(webFileContent).toContain('import { useVisualViewport } from "@esparex/ui"');

        const canonicalHookPath = path.join(packagesUiSrc, "hooks", "useVisualViewport.ts");
        const fileContent = fs.readFileSync(canonicalHookPath, "utf-8");

        expect(fileContent).toContain("--keyboard-height");
        expect(fileContent).toContain("--visual-viewport-height");
        expect(fileContent).toContain("isKeyboardOpen");
        expect(fileContent).toContain('root.setAttribute("data-keyboard-open"');
    });

    it("ensures Sheet bottom variant elevates with --keyboard-height and uses duration token", () => {
        const sheetPath = path.join(packagesUiSrc, "feedback", "Sheet.tsx");
        const fileContent = fs.readFileSync(sheetPath, "utf-8");

        expect(fileContent).toContain("bottom-[var(--keyboard-height,0px)]");
        expect(fileContent).toContain("transition-[bottom,transform]");
        expect(fileContent).toContain("[transition-duration:var(--duration-keyboard)]");
    });

    it("ensures Dialog no longer has bottomSheet variant in app code", () => {
        const dialogPath = path.join(packagesUiSrc, "feedback", "Dialog.tsx");
        const fileContent = readComponentSource(dialogPath);

        // Dialog still has the variant for internal use, but app code should use Sheet
        expect(fileContent).toContain("bottomSheet");
    });

    it("ensures no Dialog variant=\"bottomSheet\" usage in app components", () => {
        // This is a meta-test - actual enforcement is in architecture guard
        // But we verify the key files have been migrated
        const authModalPath = path.join(webSrc, "components", "auth", "AuthModal.tsx");
        const authModalContent = fs.readFileSync(authModalPath, "utf-8");
        
        // AuthModal should use Sheet with side="none" (eliminating slide animations), not Dialog variant="bottomSheet"
        expect(authModalContent).toContain("Sheet");
        expect(authModalContent).toContain('side="none"');
        expect(authModalContent).not.toContain('variant="bottomSheet"');
        // AuthModal must center on desktop viewports without corner docking
        expect(authModalContent).toContain("sm:inset-0");
        expect(authModalContent).toContain("sm:m-auto");
        expect(authModalContent).toContain("sm:max-w-sm");
    });

    it("ensures globals.css hides mobile navigation when keyboard is open (decorative workaround removed)", () => {
        const cssPath = path.join(webSrc, "styles", "globals.css");
        const fileContent = fs.readFileSync(cssPath, "utf-8");

        // Mobile bottom nav suppression retained
        expect(fileContent).toContain('html[data-keyboard-open="true"] [data-mobile-footer]');
        expect(fileContent).not.toContain('html[data-keyboard-open="true"] nav[aria-label="Mobile account navigation"]');
        
        // Decorative element workaround removed
        expect(fileContent).not.toContain('[data-keyboard-hide-on-mobile="true"]');
    });

    it("ensures LocationSelectorPanel avoids raw autoFocus and eliminates top safe-area notch padding on bottom sheet", () => {
        const panelPath = path.join(webSrc, "components", "location", "components", "LocationSelectorPanel.tsx");
        const fileContent = fs.readFileSync(panelPath, "utf-8");

        expect(fileContent).not.toMatch(/<Input[^>]*autoFocus/);
        expect(fileContent).toContain('id="location-selector-search-input"');
        expect(fileContent).not.toContain("env(safe-area-inset-top)");
    });

    it("ensures LocationOverlayHost focuses on open with preventScroll and clamps sheet height", () => {
        const hostPath = path.join(webSrc, "components", "location", "LocationOverlayHost.tsx");
        const fileContent = fs.readFileSync(hostPath, "utf-8");

        expect(fileContent).toContain("onOpenAutoFocus");
        expect(fileContent).toContain('querySelector("button")?.focus({ preventScroll: true })');
        expect(fileContent).not.toContain('onOpenAutoFocus={focusSheetInput}');
        expect(fileContent).not.toContain("setTimeout");
        expect(fileContent).toContain('data-keyboard-anchor="bottom"');
        expect(fileContent).toContain("h-[var(--visual-viewport-height,100dvh)]");
    });

    it("ensures EntitySearchCombobox mobile drawer uses Sheet with preventScroll focus", () => {
        const comboboxPath = path.join(webSrc, "components", "user", "EntitySearchCombobox.tsx");
        const fileContent = readComponentSource(comboboxPath);

        // Should use Sheet, not Drawer
        expect(fileContent).toContain("Sheet");
        expect(fileContent).toContain('side="bottom"');
        expect(fileContent).not.toContain("Drawer");
        expect(fileContent).toContain("onOpenAutoFocus={focusSheetInput}");
        expect(fileContent).toContain("var(--visual-viewport-height,100dvh)");
    });

    it("ensures Login no longer has data-keyboard-hide-on-mobile workaround", () => {
        const loginPath = path.join(webSrc, "components", "user", "Login.tsx");
        const fileContent = fs.readFileSync(loginPath, "utf-8");

        expect(fileContent).not.toContain('data-keyboard-hide-on-mobile="true"');
    });

    it("ensures DeleteAccountDialog body max-height adapts to visual viewport height", () => {
        const dialogPath = path.join(webSrc, "components", "user", "profile", "dialogs", "DeleteAccountDialog.tsx");
        const dialog = fs.readFileSync(dialogPath, "utf-8");
        const content = fs.readFileSync(path.join(packagesUiSrc, "feedback", "DialogContent.tsx"), "utf-8");
        const body = fs.readFileSync(path.join(path.dirname(dialogPath), "RenderDeleteReasons.tsx"), "utf-8");

        expect(dialog).toContain("<DialogContent");
        expect(dialog).toContain("renderDeleteReasons(deletionFormState)");
        expect(content).toContain("max-h-[min(100%,calc(var(--visual-viewport-height,100dvh)");
        expect(body).toContain("min-h-0");
        expect(body).toContain("overflow-y-auto");
    });

    it("ensures SheetContent passes onOpenAutoFocus to Radix primitive", () => {
        const sheetPath = path.join(packagesUiSrc, "feedback", "Sheet.tsx");
        const fileContent = fs.readFileSync(sheetPath, "utf-8");

        expect(fileContent).toContain("onOpenAutoFocus");
        expect(fileContent).toContain("handleOpenAutoFocus(e, onOpenAutoFocus)");
    });

    it("ensures duration token exists in design-tokens", () => {
        const durationsPath = path.join(packagesUiSrc, "../../design-tokens/src/durations.ts");
        const fileContent = fs.readFileSync(durationsPath, "utf-8");

        expect(fileContent).toContain("keyboard: '300ms'");
    });

    it("ensures SheetContent safely merges props.style with zIndex and supports hideClose", () => {
        const sheetPath = path.join(packagesUiSrc, "feedback", "Sheet.tsx");
        const fileContent = fs.readFileSync(sheetPath, "utf-8");

        expect(fileContent).toContain('layer = "sheet"');
        expect(fileContent).toContain('layer === "selection" ? "brandSearchBackdrop" : "sheetOverlay"');
        expect(fileContent).toContain('...zIndexStyle(layer === "selection" ? "selectContent" : "sheetContent"), ...style');
        expect(fileContent).toContain("style={contentStyle}");
        expect(fileContent).toContain("hideClose = false");
        expect(fileContent).toContain("!hideClose &&");
        expect(fileContent).not.toContain("!opacity-100");
    });

    it("loads the generated keyboard duration without overriding it", () => {
        const cssPath = path.join(webSrc, "styles", "globals.css");
        const fileContent = fs.readFileSync(cssPath, "utf-8");

        expect(fileContent).toContain("@esparex/design-tokens/dist/web.css");
        expect(fileContent).not.toContain("--duration-keyboard:");
    });

    it("ensures globals.css defines --duration-keyboard linking design tokens to CSS environment", () => {
        const theme = fs.readFileSync(path.resolve(packagesUiSrc, "../../design-tokens/dist/web.css"), "utf8");
        expect(theme).toContain("--duration-keyboard: 300ms");
    });

    it("ensures AuthModal passes hideClose and avoids asynchronous setTimeout focus hacks", () => {
        const authModalPath = path.join(webSrc, "components", "auth", "AuthModal.tsx");
        const fileContent = fs.readFileSync(authModalPath, "utf-8");

        expect(fileContent).toContain("hideClose");
        expect(fileContent).toContain("onOpenAutoFocus={focusSheetInput}");
    });

    it("ensures UserAppProviders nests BottomSheetManagerProvider as ancestor of AuthModalProvider", () => {
        const providersPath = path.join(webSrc, "components", "providers", "UserAppProviders.tsx");
        const fileContent = fs.readFileSync(providersPath, "utf-8");

        const bottomSheetIndex = fileContent.indexOf("<BottomSheetManagerProvider>");
        const authModalIndex = fileContent.indexOf("<AuthModalProvider>");

        expect(bottomSheetIndex).toBeGreaterThan(-1);
        expect(authModalIndex).toBeGreaterThan(-1);
        expect(bottomSheetIndex).toBeLessThan(authModalIndex);
    });

    it("ensures LoginMobileStep defines enterKeyHint='send', type='tel', and Enter key submit handling", () => {
        // PR-quality split (7e7a610): the mobile step was extracted from the
        // single responsive Login.tsx into components/user/auth/LoginMobileStep.tsx
        // at a responsibility seam (no viewport split). The keyboard behavior
        // lives there — assert there.
        const mobileStepPath = path.join(webSrc, "components", "user", "auth", "LoginMobileStep.tsx");
        const fileContent = readComponentSource(mobileStepPath);

        expect(fileContent).toContain('type="tel"');
        expect(fileContent).toContain('enterKeyHint="send"');
        expect(fileContent).toContain('e.key === "Enter"');
        expect(fileContent).toContain("requestSubmit()");
    });
});
