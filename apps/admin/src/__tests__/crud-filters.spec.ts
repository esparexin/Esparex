// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { useAdminCrudList } from "@/hooks/useAdminCrudList";

it("keeps edits across equivalent defaults and fetches once for changed defaults", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const root = createRoot(document.createElement("div"));
    const fetchPage = vi.fn(async () => ({ items: ["row"] }));
    let list!: ReturnType<typeof useAdminCrudList<string, { q: string }>>;
    function Probe({ q, limit }: { q: string; limit: number }) {
        list = useAdminCrudList({ initialFilters: { q }, initialPagination: { limit }, fetchPage });
        return null;
    }
    const render = (q: string, limit: number) =>
        act(async () => { root.render(createElement(Probe, { q, limit })); });

    try {
        await render("initial", 10);
        await act(async () => { list.setPage(3); });
        await act(async () => { list.setFilters({ q: "edited" }); });
        expect(list.pagination.page).toBe(1);
        await act(async () => { list.setPage(2); });
        fetchPage.mockClear();
        await render("initial", 10);
        expect(list.filters.q).toBe("edited");
        expect(fetchPage).not.toHaveBeenCalled();
        await render("updated", 25);
        expect(fetchPage).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
            filters: { q: "updated" },
            pagination: expect.objectContaining({ page: 2, limit: 25 }),
        }));
    } finally {
        act(() => root.unmount());
        vi.unstubAllGlobals();
    }
});
