import { describe, expect, it } from "vitest";
import { fontSizePx, nativeFontSizes, webTypography } from '@esparex/design-tokens';
import fs from "node:fs";
import path from "node:path";
import { collectSourceFiles, WEB_SRC, readComponentSource } from './typographySources';
import { registerNavigationAndTokenChecks } from './navigationAndTokenCases';

describe("Mobile Typography & Layout SSOT Governance", () => {
    it("ensures zero hallucinated/alien typography classes exist in apps/web/src", () => {
        const sourceFiles = collectSourceFiles(WEB_SRC, [".tsx", ".ts"]);
        const FORBIDDEN_TOKENS = ["text-3xs", "text-heading-sm", "text-headline", "text-title"];
        const violations: string[] = [];

        for (const file of sourceFiles) {
            const content = fs.readFileSync(file, "utf-8");
            for (const token of FORBIDDEN_TOKENS) {
                const regex = new RegExp(`\\b${token}\\b`);
                if (regex.test(content)) {
                    violations.push(`${path.relative(WEB_SRC, file)}: found forbidden token "${token}"`);
                }
            }
        }

        expect(violations).toEqual([]);
    });

    it("ensures zero zombie .account-* utility classes exist in globals.css", () => {
        const globalsCssPath = path.join(WEB_SRC, "styles", "globals.css");
        const content = fs.readFileSync(globalsCssPath, "utf-8");
        const FORBIDDEN_ACCOUNT_CLASSES = [
            ".account-page-title",
            ".account-section-title",
            ".account-body-text",
            ".account-card-surface",
            ".account-price-stat",
            ".account-field-label",
            ".account-input-text",
            ".account-micro-text",
            ".account-container",
        ];

        const found = FORBIDDEN_ACCOUNT_CLASSES.filter((cls) => content.includes(cls));
        expect(found).toEqual([]);
    });

    it("ensures SelectTrigger does not override mobile base font size with sub-16px tokens", () => {
        const componentFiles = collectSourceFiles(path.join(WEB_SRC, "components"), [".tsx"]);
        const violations: string[] = [];

        for (const file of componentFiles) {
            const content = fs.readFileSync(file, "utf-8");
            // Match <SelectTrigger ... className="..." ...>
            const matches = content.matchAll(/<SelectTrigger\b([^>]*?)>/g);
            for (const match of matches) {
                const attrs = match[1] ?? "";
                const classMatch = attrs.match(/className=["']([^"']*)["']/);
                if (classMatch) {
                    const classes = classMatch[1] ?? "";
                    if ((classes.includes("text-caption") || classes.includes("text-xs")) && !classes.includes("text-body-lg")) {
                        violations.push(
                            `${path.relative(WEB_SRC, file)}: SelectTrigger has sub-16px class "${classes}" which triggers iOS Safari zoom`,
                        );
                    }
                }
            }
        }

        expect(violations).toEqual([]);
    });

    it("ensures BusinessPostFAB suppresses on account, chat, and admin routes", () => {
        const fabPath = path.join(WEB_SRC, "components", "layout", "BusinessPostFAB.tsx");
        const content = readComponentSource(fabPath);
        expect(content).toContain("getMobileChromePolicy(pathname)");
        expect(content).toContain("if (!policy.showMobileBottomNav) return null");
    });

    it("ensures zero text-caption sm:text-body anti-pattern across all web components and pages", () => {
        const sourceFiles = collectSourceFiles(WEB_SRC, [".tsx", ".ts"]);
        const violations: string[] = [];

        for (const file of sourceFiles) {
            const content = fs.readFileSync(file, "utf-8");
            const lines = content.split("\n");
            lines.forEach((line, idx) => {
                if (line.trim().startsWith("//") || line.trim().startsWith("*")) return;
                if (/text-caption\s+(sm|md):text-body/.test(line)) {
                    violations.push(
                        `${path.relative(WEB_SRC, file)}:${idx + 1}: contains anti-pattern "text-caption sm/md:text-body" which causes mobile typography inconsistency`,
                    );
                }
            });
        }

        expect(violations).toEqual([]);
    });

    it("ensures zero raw Tailwind scale tokens across all web source components and pages", () => {
        const sourceFiles = collectSourceFiles(WEB_SRC, [".tsx", ".ts"]);
        const FORBIDDEN_DEFAULT_TOKENS = [
            /\btext-xs\b/,
            /\btext-sm\b/,
            /\btext-base\b/,
            /\btext-lg\b/,
            /\btext-xl\b/,
            /\btext-2xl\b/,
            /\btext-3xl\b/,
            /\btext-4xl\b/,
        ];
        const violations: string[] = [];

        for (const file of sourceFiles) {
            const content = fs.readFileSync(file, "utf-8");
            const lines = content.split("\n");
            lines.forEach((line, idx) => {
                // Ignore comments
                if (line.trim().startsWith("//") || line.trim().startsWith("*")) return;
                const cleanedLine = line
                    .replace(/\btext-body-lg\b/g, "")
                    .replace(/placeholder:text-\w+/g, "");
                for (const tokenRegex of FORBIDDEN_DEFAULT_TOKENS) {
                    if (tokenRegex.test(cleanedLine)) {
                        violations.push(
                            `${path.relative(WEB_SRC, file)}:${idx + 1}: contains non-SSOT typography token: "${line.trim()}"`,
                        );
                    }
                }
            });
        }

        expect(violations).toEqual([]);
    });

    it("ensures AccountNavItemList menu items consistently use text-body", () => {
        const navListPath = path.join(WEB_SRC, "components", "user", "AccountNavItemList.tsx");
        const content = fs.readFileSync(navListPath, "utf-8");
        expect(content).toContain("text-body");
        expect(content).not.toContain("text-caption sm:text-body");
    });

    it("ensures form inputs in profile tabs enforce mobile zoom prevention (Rule #7)", () => {
        const profileTabsDir = path.join(WEB_SRC, "components", "user", "profile", "tabs");
        const tabFiles = collectSourceFiles(profileTabsDir, [".tsx"]);
        const violations: string[] = [];

        for (const file of tabFiles) {
            const content = fs.readFileSync(file, "utf-8");
            // Find <Input or <input matches
            const inputMatches = content.matchAll(/<Input\b([^>]*?)>/g);
            for (const match of inputMatches) {
                const attrs = match[1] ?? "";
                const classMatch = attrs.match(/className=["']([^"']*)["']/);
                if (classMatch) {
                    const classes = classMatch[1] ?? "";
                    // If className sets text-body without text-body-lg, it's 14px on mobile
                    if (/\btext-body\b/.test(classes) && !/\btext-body-lg\b/.test(classes)) {
                        violations.push(
                            `${path.relative(WEB_SRC, file)}: Input has sub-16px mobile class "${classes}" (must use text-body-lg md:text-body)`,
                        );
                    }
                }
            }
        }

        expect(violations).toEqual([]);
    });

    it("ensures zero alien font weights (font-black, font-extrabold) across all web components and pages", () => {
        const files = collectSourceFiles(WEB_SRC, [".tsx", ".ts"]);
        const violations: string[] = [];

        for (const file of files) {
            const content = fs.readFileSync(file, "utf-8");
            const lines = content.split("\n");
            lines.forEach((line, idx) => {
                if (line.trim().startsWith("//") || line.trim().startsWith("*")) return;
                if (/\bfont-(black|extrabold)\b/.test(line)) {
                    violations.push(
                        `${path.relative(WEB_SRC, file)}:${idx + 1}: contains alien font weight (only normal, medium, semibold, bold are permitted)`,
                    );
                }
            });
        }

        expect(violations).toEqual([]);
    });

    it('keeps native and browser input sizes aligned independently of the NativeWind rem base', () => {
        expect(webTypography.fontSize['body-lg'][0]).toBe('1rem');
        expect(nativeFontSizes['body-lg']).toEqual(['16px', { lineHeight: '24px', letterSpacing: '0px' }]);
        expect(fontSizePx('caption')).toBe(12);
        expect(webTypography.fontSize.base).toEqual(webTypography.fontSize.body);
    });

    registerNavigationAndTokenChecks();
});
