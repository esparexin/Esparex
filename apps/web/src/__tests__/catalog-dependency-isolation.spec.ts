// @vitest-environment jsdom
import { act, createElement, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import { LISTING_TYPE } from "@esparex/contracts";
import { useBrandCatalog } from "@/hooks/listings/useBrandCatalog";
import { useSparePartCatalog } from "@/hooks/listings/useSparePartCatalog";
import { getBrands, getSpareParts, type Brand } from "@/lib/api/user/masterData";

vi.mock("@/lib/api/user/masterData", () => ({ getBrands: vi.fn(), getSpareParts: vi.fn() }));

it("isolates delayed TV results from laptops and mobiles and reuses the warm TV entry", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const client = new QueryClient();
    const root = createRoot(document.createElement("div"));
    const tv = "507f1f77bcf86cd799439011";
    const laptop = "507f1f77bcf86cd799439012";
    const mobile = "507f1f77bcf86cd799439013";
    let finishTV!: (rows: Brand[]) => void;
    const delayed = new Promise<Brand[]>(resolve => { finishTV = resolve; });
    vi.mocked(getBrands).mockImplementation(async id => id === tv ? delayed : [{ id, name: id }]);
    vi.mocked(getSpareParts).mockImplementation(async id => [{ id, name: String(id) }]);
    let brands!: ReturnType<typeof useBrandCatalog>;
    let parts!: ReturnType<typeof useSparePartCatalog>;
    function Catalog() {
        const b = useBrandCatalog({ categoryMap: {} });
        const p = useSparePartCatalog({ listingType: LISTING_TYPE.AD });
        useEffect(() => { brands = b; parts = p; }, [b, p]);
        return null;
    }
    async function select(id: string) {
        await act(async () => {
            await brands.loadBrandsForCategory(id);
            await parts.loadSparePartsForCategory(id);
        });
    }
    async function verify(id: string) {
        await vi.waitFor(async () => {
            await act(async () => {});
            expect(brands.availableBrands).toEqual([id]);
            expect(parts.availableSpareParts.map(part => part.id)).toEqual([id]);
        });
    }
    try {
        await act(async () => root.render(createElement(QueryClientProvider, { client }, createElement(Catalog))));
        await select(tv);
        await select(laptop);
        await verify(laptop);
        await act(async () => finishTV([{ id: tv, name: tv }]));
        await verify(laptop);
        await select(mobile);
        await verify(mobile);
        await select(tv);
        await verify(tv);
        expect(getBrands).toHaveBeenCalledTimes(3);
        expect(getSpareParts).toHaveBeenCalledTimes(3);
    } finally {
        act(() => root.unmount());
        client.clear();
        vi.unstubAllGlobals();
        vi.resetAllMocks();
    }
});
