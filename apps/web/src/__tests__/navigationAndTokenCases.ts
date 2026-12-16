import { expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { WEB_SRC, collectSourceFiles, ADMIN_SRC, UI_SRC } from './typographySources';

export function registerNavigationAndTokenChecks() {
    it("ensures zero ghost navigation states in mobile bottom nav for all profile tab values", async () => {
        const { resolveBottomNavActiveTab } = await import("@/config/navigation");
        const allTabValues: Array<"personal" | "mylistings" | "messages" | "saved" | "business" | "plans" | "buyplans" | "settings" | "smartalerts" | "purchases" | "more"> = [
            "personal",
            "mylistings",
            "messages",
            "saved",
            "business",
            "plans",
            "buyplans",
            "settings",
            "smartalerts",
            "purchases",
            "more",
        ];

        const validBottomNavItems = ["personal", "mylistings", "messages", "smartalerts", "more"];

        for (const tab of allTabValues) {
            const resolved = resolveBottomNavActiveTab(tab);
            expect(validBottomNavItems).toContain(resolved);
        }

        // Secondary tabs must resolve to "more" so they are highlighted properly
        expect(resolveBottomNavActiveTab("settings")).toBe("more");
        expect(resolveBottomNavActiveTab("plans")).toBe("more");
        expect(resolveBottomNavActiveTab("saved")).toBe("more");
        expect(resolveBottomNavActiveTab("business")).toBe("more");
        expect(resolveBottomNavActiveTab("buyplans")).toBe("more");
    });

    it("ensures child account tabs do not declare competing max-w-* container classes", () => {
        const tabsDir = path.join(WEB_SRC, "components", "user", "profile", "tabs");
        const tabFiles = ["PlansTab.tsx", "BusinessTab.tsx", "SettingsTab.tsx"];
        const violations: string[] = [];

        for (const fileName of tabFiles) {
            const filePath = path.join(tabsDir, fileName);
            if (!fs.existsSync(filePath)) continue;
            const content = fs.readFileSync(filePath, "utf-8");
            // Match outer container className containing max-w-2xl, max-w-4xl, etc.
            if (/className="[^"]*max-w-(2xl|4xl|5xl|6xl|7xl)[^"]*"/.test(content)) {
                violations.push(
                    `${fileName}: contains conflicting root max-w-* (layout shell in ProfileSettingsSidebar must own container width)`,
                );
            }
        }

        expect(violations).toEqual([]);
    });

    it("ensures zero placeholder:text-small overrides exist across all components", () => {
        const componentsDir = path.join(WEB_SRC, "components");
        const componentFiles = collectSourceFiles(componentsDir, [".tsx"]);
        const violations: string[] = [];

        for (const file of componentFiles) {
            const content = fs.readFileSync(file, "utf-8");
            if (content.includes("placeholder:text-small")) {
                violations.push(
                    `${path.relative(WEB_SRC, file)}: contains placeholder:text-small (must use placeholder:text-foreground-subtle)`,
                );
            }
        }

        expect(violations).toEqual([]);
    });

    it("ensures ReportChatDialog consumes @esparex/ui primitives rather than raw HTML", () => {
        const reportChatPath = path.join(WEB_SRC, "components", "chat", "ReportChatDialog.tsx");
        const content = fs.readFileSync(reportChatPath, "utf-8");
        expect(content).not.toContain("<select");
        expect(content).not.toContain("<textarea");
        expect(content).toContain("<Select");
        expect(content).toContain("<Textarea");
        expect(content).not.toContain("⚑");
    });

    it("ensures zero raw oversize typography scale tokens (text-5xl through text-9xl) across web, admin, and ui primitives", () => {
        const targetDirs = [WEB_SRC, ADMIN_SRC, UI_SRC];
        const FORBIDDEN_OVERSIZE = [/\btext-5xl\b/, /\btext-6xl\b/, /\btext-7xl\b/, /\btext-8xl\b/, /\btext-9xl\b/];
        const violations: string[] = [];

        for (const dir of targetDirs) {
            const files = collectSourceFiles(dir, [".tsx", ".ts"]);
            for (const file of files) {
                const content = fs.readFileSync(file, "utf-8");
                const lines = content.split("\n");
                lines.forEach((line, idx) => {
                    if (line.trim().startsWith("//") || line.trim().startsWith("*")) return;
                    for (const regex of FORBIDDEN_OVERSIZE) {
                        if (regex.test(line)) {
                            violations.push(
                                `${path.relative(path.resolve(WEB_SRC, "../.."), file)}:${idx + 1}: contains oversize typography token: "${line.trim()}"`
                            );
                        }
                    }
                });
            }
        }

        expect(violations).toEqual([]);
    });

    it("ensures form labels in @esparex/ui primitives enforce font-medium and never use font-bold or font-semibold", () => {
        const formDir = path.join(UI_SRC, "forms");
        const formFiles = collectSourceFiles(formDir, [".tsx", ".ts"]);
        const violations: string[] = [];

        for (const file of formFiles) {
            const content = fs.readFileSync(file, "utf-8");
            // Check for <label or Label declarations with font-bold or font-semibold
            const labelRegex = /<(?:label|Label|FieldLabel)\b[^>]*className=[^>]*\bfont-(?:bold|semibold)\b/g;
            const matches = content.match(labelRegex);
            if (matches) {
                violations.push(
                    `${path.relative(UI_SRC, file)}: form label uses heavy font weight (${matches.join(", ")}) — must use font-medium`
                );
            }
        }

        expect(violations).toEqual([]);
    });

    it("ensures zero banned obsolete tokens exist in @esparex/ui and apps/admin", () => {
        const targetDirs = [ADMIN_SRC, UI_SRC];
        const BANNED = ["text-3xs", ["text", "2xs"].join("-"), "text-heading-sm", "text-headline", "text-title"];
        const violations: string[] = [];

        for (const dir of targetDirs) {
            const files = collectSourceFiles(dir, [".tsx", ".ts"]);
            for (const file of files) {
                const content = fs.readFileSync(file, "utf-8");
                for (const token of BANNED) {
                    const regex = new RegExp(`\\b${token}\\b`);
                    if (regex.test(content)) {
                        violations.push(`${path.relative(path.resolve(WEB_SRC, "../.."), file)}: found banned token "${token}"`);
                    }
                }
            }
        }

        expect(violations).toEqual([]);
    });
}
