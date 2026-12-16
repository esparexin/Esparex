"use client";
import { useCallback, useEffect } from "react";
import { chatApi } from "@/lib/api/chatApi";
import { notify } from "@/lib/feedback";
import { isListingUnavailableError } from "@/lib/listings/listingUnavailable";
import { buildChatConversationRoute } from "@/lib/chatUiRoutes";
import { useListingManagementActions } from './useListingManagementActions';

export function useListingChat(listingManagementActionsState: ReturnType<typeof useListingManagementActions>) {
    const {
        ad, user, isAuthResolved, router, showLogin, isStartingChat, setIsStartingChat,
        pendingChatIntentRef, handleListingUnavailable,
    } = listingManagementActionsState;

    const startChatWithSeller = useCallback(async (returnTo: string) => {
        if (!ad?.id) {
            notify.error("Chat is unavailable for this listing right now");
            return;
        }

        setIsStartingChat(true);
        try {
            const result = await chatApi.start(String(ad.id), { silent: true });
            const chatUrl = buildChatConversationRoute(String(result.conversationId), { returnTo });
            void router.push(chatUrl);
        } catch (chatError) {
            if (isListingUnavailableError(chatError)) {
                handleListingUnavailable();
                return;
            }
            notify.error(chatError instanceof Error ? chatError.message : "Failed to start chat");
        } finally {
            setIsStartingChat(false);
        }
    }, [setIsStartingChat, ad, handleListingUnavailable, router]);

    useEffect(() => {
        if (!pendingChatIntentRef.current || !isAuthResolved) return;
        if (!user) return;

        const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        pendingChatIntentRef.current = false;

        void (async () => { await startChatWithSeller(returnTo); })();
    }, [pendingChatIntentRef, isAuthResolved, startChatWithSeller, user]);

    const handleChatWithSeller = () => {
        if (isStartingChat) return;

        const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;

        if (!user) {
            pendingChatIntentRef.current = true;
            showLogin(returnTo);
            return;
        }

        void startChatWithSeller(returnTo);
    };

    return { handleChatWithSeller };
}
