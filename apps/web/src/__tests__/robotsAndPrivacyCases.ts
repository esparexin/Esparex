import { readComponentSource } from './typographySources';
import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
import robots from "@/app/robots";

export function registerRobotsAndPrivacy() {
    describe("6. Web Robots Policy", () => {
        it("explicitly disallows all sensitive and private routes", () => {
            const result = robots();
            const rules = result.rules;
            const disallow = Array.isArray(rules) ? rules[0]?.disallow : rules?.disallow;
            const disallowList = Array.isArray(disallow) ? disallow : [disallow || ""];

            expect(disallowList).toContain("/account/");
            expect(disallowList).toContain("/chat");
            expect(disallowList).toContain("/chat/");
            expect(disallowList).toContain("/post-ad");
            expect(disallowList).toContain("/post-service");
            expect(disallowList).toContain("/post-spare-part-listing");
            expect(disallowList).toContain("/edit-ad/");
            expect(disallowList).toContain("/edit-service/");
            expect(disallowList).toContain("/edit-spare-part/");
            expect(disallowList).toContain("/business/edit");
            expect(disallowList).toContain("/internal/");
            expect(disallowList).toContain("/api/");
            expect(disallowList).toContain("/admin/");

            expect(result.sitemap).toBe("https://esparex.in/sitemap.xml");
        });
    });

    describe("7. Sensitive Form Placeholders Security Verification", () => {
        const repoRoot = path.resolve(__dirname, "../../../..");

        it("admin login page contains no company email or default OTP placeholders", () => {
            const loginPath = path.join(repoRoot, "apps/admin/src/app/login/page.tsx");
            const content = readComponentSource(loginPath);

            expect(content).not.toContain('placeholder="admin@esparex.com"');
            expect(content).not.toContain('placeholder="000000"');
            expect(content).toContain('placeholder="Your admin email address"');
            expect(content).toContain('placeholder="6-digit code"');
        });

        it("AdminUserFormCard enforces autoComplete and non-label placeholders", () => {
            const cardPath = path.join(repoRoot, "apps/admin/src/components/system/adminUsers/AdminUserFormCard.tsx");
            const content = readComponentSource(cardPath);

            expect(content).not.toMatch(/placeholder="Password"/);
            expect(content).toContain('placeholder="Set initial password"');
            expect(content).toContain('autoComplete="new-password"');
            expect(content).toContain('placeholder="Admin email address"');
            expect(content).toContain('autoComplete="email"');
        });

        it("admin users page and schemas use canonical listings:write instead of ads:write in examples", () => {
            const pagePath = path.join(repoRoot, "apps/admin/src/app/(protected)/(system)/admin-users/page.tsx");
            const content = readComponentSource(pagePath);

            expect(content).not.toContain('ads:write');
            expect(content).toContain('permissionsPlaceholder="Comma-separated permission scopes (e.g. users:read, listings:write)"');

            const schemaPath = path.join(repoRoot, "apps/admin/src/schemas/admin.schemas.ts");
            const schemaContent = fs.readFileSync(schemaPath, "utf8");
            expect(schemaContent).not.toContain('ads:write');
            expect(schemaContent).toContain('users:read or listings:write');
        });

        it("campaign settings modal uses safe example.com domain", () => {
            const modalPath = path.join(repoRoot, "apps/admin/src/app/(protected)/(system)/settings/components/monetization/CampaignEditModal.tsx");
            const content = readComponentSource(modalPath);

            expect(content).not.toContain('placeholder="https://partner.com"');
            expect(content).toContain('placeholder="https://advertiser.example.com"');
            expect(content).toContain('placeholder="Google AdSense slot ID"');
        });

        it("user profile email placeholder uses personal generic email", () => {
            const emailSectionPath = path.join(repoRoot, "apps/web/src/components/user/profile/tabs/PersonalProfileEmailSection.tsx");
            const content = fs.readFileSync(emailSectionPath, "utf8");

            expect(content).not.toContain('placeholder="name@company.com"');
            expect(content).toContain('placeholder="your@email.com"');
        });
    });
}
