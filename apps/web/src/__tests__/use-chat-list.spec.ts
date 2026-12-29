// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { chatApi } from "@/lib/api/chatApi";
import { dispatchChatInboxUpdated } from "@/lib/chatEvents";
import { useChatUnreadCount } from "@/hooks/useChatUnreadCount";
import { useChatList } from "@/hooks/useChatList";

vi.mock("@/lib/api/chatApi", () => ({ chatApi: { list: vi.fn() } }));
vi.mock("@/lib/chatSocket", () => ({ getChatSocket: vi.fn() }));

import { mergeRefreshedConversations } from "@/hooks/useChatList";
import type { IConversationDTO } from "@esparex/contracts";

const conversation = (id: string, updatedAt: string): IConversationDTO => ({
    id,
    ad: {
        id: `ad-${id}`,
        title: `Listing ${id}`,
    },
    buyer: {
        id: `buyer-${id}`,
        name: `Buyer ${id}`,
    },
    seller: {
        id: `seller-${id}`,
        name: `Seller ${id}`,
    },
    unreadBuyer: 0,
    unreadSeller: 0,
    isBlocked: false,
    isAdClosed: false,
    createdAt: updatedAt,
    updatedAt,
    lastMessageAt: updatedAt,
});

describe("mergeRefreshedConversations", () => {
    it("keeps already-loaded older conversations when page one refreshes", () => {
        const existing = [
            conversation("a", "2026-03-28T09:00:00.000Z"),
            conversation("b", "2026-03-28T08:00:00.000Z"),
            conversation("c", "2026-03-28T07:00:00.000Z"),
            conversation("d", "2026-03-28T06:00:00.000Z"),
        ];

        const refreshed = [
            conversation("b", "2026-03-28T10:00:00.000Z"),
            conversation("e", "2026-03-28T09:30:00.000Z"),
            conversation("a", "2026-03-28T09:00:00.000Z"),
        ];

        expect(mergeRefreshedConversations(existing, refreshed).map((item) => item.id)).toEqual([
            "b",
            "e",
            "a",
            "c",
            "d",
        ]);
    });

    it("does not duplicate conversations that already exist in the loaded tail", () => {
        const existing = [
            conversation("x", "2026-03-28T09:00:00.000Z"),
            conversation("y", "2026-03-28T08:00:00.000Z"),
        ];

        const refreshed = [
            conversation("y", "2026-03-28T10:00:00.000Z"),
            conversation("x", "2026-03-28T09:00:00.000Z"),
        ];

        expect(mergeRefreshedConversations(existing, refreshed).map((item) => item.id)).toEqual([
            "y",
            "x",
        ]);
    });
});

it("shares active reads across inbox and badge without losing updates or polling in background", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    const client = new QueryClient();
    const host = document.createElement("div");
    const root = createRoot(host);
    const row = conversation("a", "2026-03-28T09:00:00.000Z");
    const list = vi.mocked(chatApi.list).mockResolvedValue({ success: true, data: [{ ...row, unreadBuyer: 2 }] });
    function Inbox({ archived }: { archived: boolean }) {
        const inbox = useChatList(row.buyer.id, archived ? "archived" : "active");
        const count = useChatUnreadCount(row.buyer.id);
        return createElement("div", null, inbox.conversations.length + "/" + count);
    }
    const show = (archived: boolean) => act(async () => {
        root.render(createElement(QueryClientProvider, { client }, createElement(Inbox, { archived })));
    });
    try {
        await show(false);
        expect(host.textContent).toBe("1/2");
        expect(list).toHaveBeenCalledTimes(1);
        await act(async () => { vi.advanceTimersByTime(10_000); });
        await act(async () => { vi.advanceTimersByTime(10_000); });
        await act(async () => { vi.advanceTimersByTime(10_000); });
        expect(list).toHaveBeenCalledTimes(4);
        visibility.mockReturnValue("hidden");
        await act(async () => { vi.advanceTimersByTime(30_000); });
        expect(list).toHaveBeenCalledTimes(4);
        list.mockResolvedValue({ success: true, data: [] });
        await act(async () => dispatchChatInboxUpdated());
        expect(list).toHaveBeenCalledTimes(5);
        expect(host.textContent).toBe("0/0");
        let release!: () => void;
        const pending = new Promise<void>(resolve => { release = resolve; });
        list.mockImplementationOnce(async () => {
            await pending;
            return { success: true, data: [] };
        });
        list.mockResolvedValue({ success: true, data: [{ ...row, unreadBuyer: 3 }] });
        await act(async () => dispatchChatInboxUpdated());
        await act(async () => dispatchChatInboxUpdated());
        expect(list).toHaveBeenCalledTimes(6);
        await act(async () => release());
        expect(list).toHaveBeenCalledTimes(7);
        expect(host.textContent).toBe("1/3");
        await show(true);
        list.mockClear();
        await act(async () => dispatchChatInboxUpdated());
        expect(list).toHaveBeenCalledTimes(2);
        expect(list).toHaveBeenCalledWith(undefined, "active");
        expect(list).toHaveBeenCalledWith(undefined, "archived");
    } finally {
        act(() => root.unmount());
        client.clear();
        visibility.mockRestore();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    }
});
