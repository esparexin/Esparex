import { describe, expect, it, vi, afterEach } from "vitest";
import { fetchPostingBalance } from "../app/(private)/post-ad/postingBalance";
import fs from "fs";
import path from "path";

describe("Navigation Quality Verification (FIND-011)", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("distinguishes SSR failures from a confirmed zero posting balance", async () => {
        const data = { freeLimit: 8, freeUsed: 8, freeRemaining: 0, paidCredits: 2, totalRemaining: 0 };
        const read = vi.fn()
            .mockResolvedValueOnce(Response.json({ success: true, data }))
            .mockResolvedValueOnce(Response.json({ success: true, data: {} }))
            .mockResolvedValueOnce(Response.json({ success: false, data }))
            .mockResolvedValueOnce(new Response(null, { status: 401 }))
            .mockRejectedValueOnce(new Error("offline"));
        vi.stubGlobal("fetch", read);
        expect(await fetchPostingBalance("")).toEqual({ status: 200, balance: data });
        for (const status of [503, 503, 401, 503]) {
            expect(await fetchPostingBalance("")).toEqual({ status, balance: null });
        }
    });

    const webSrcDir = path.resolve(__dirname, "..");

    it("verifies post-ad/page.tsx uses next/link rather than plain <a> tags", () => {
        const filePath = path.join(webSrcDir, "app/(private)/post-ad/page.tsx");
        const content = fs.readFileSync(filePath, "utf8");

        expect(content).toContain('import Link from "next/link"');
        expect(content).toContain('<Link\n                            href="/account/plans"');
        expect(content).toContain('<Link\n                            href="/"');
        expect(content).not.toContain('<a\n                            href="/account/plans"');
    });
});
