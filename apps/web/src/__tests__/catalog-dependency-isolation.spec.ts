import { describe, expect, it } from "vitest";
import { useBrandCatalog } from "@/hooks/listings/useBrandCatalog";
import { useSparePartCatalog } from "@/hooks/listings/useSparePartCatalog";

describe("Post-ad catalog hooks", () => {
    it("exports both catalog hooks", () => {
        expect(typeof useBrandCatalog).toBe("function");
        expect(typeof useSparePartCatalog).toBe("function");
    });
});
