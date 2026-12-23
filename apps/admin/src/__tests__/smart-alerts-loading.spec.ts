// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { useAdminSmartAlerts } from "@/hooks/useAdminSmartAlerts";

const fetchPage = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/smartAlerts", () => ({ fetchSmartAlerts: fetchPage }));
vi.mock("@/lib/mapErrorToMessage", () => ({ mapErrorToMessage: (error: Error) => error.message }));

it("derives loading on the first render of each request and ignores late failures", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const root = createRoot(document.createElement("div"));
    const states: boolean[] = [];
    let list!: ReturnType<typeof useAdminSmartAlerts>;
    function Probe({ page }: { page: number }) {
        list = useAdminSmartAlerts({ view: "logs", page });
        states.push(list.isLoading);
        return null;
    }
    const render = (page: number) => act(async () => { root.render(createElement(Probe, { page })); });
    try {
        fetchPage.mockRejectedValueOnce(new Error("retry"));
        await render(1);
        expect(list.error).toBe("retry");
        let reject!: (reason: Error) => void;
        fetchPage.mockReturnValueOnce(new Promise((_, fail) => { reject = fail; }));
        states.length = 0;
        await act(async () => { list.refresh(); });
        expect(states[0]).toBe(true);
        expect(list.error).toBe("");
        fetchPage.mockResolvedValueOnce({ view: "logs", items: [], pagination: { totalPages: 2 } });
        await render(2);
        expect(fetchPage.mock.calls[1]?.[2].aborted).toBe(true);
        await act(async () => { reject(new Error("stale")); });
        expect(list.isLoading).toBe(false);
        expect(list.pagination.pages).toBe(2);
        expect(list.error).toBe("");
    } finally {
        act(() => root.unmount());
        vi.unstubAllGlobals();
    }
});
