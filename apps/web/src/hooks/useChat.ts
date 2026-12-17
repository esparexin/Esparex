'use client';
import { useEffect } from 'react';
import { shouldMarkConversationRead } from './useChatSocketEngine';
import type { IMessageDTO } from "@esparex/contracts";
import { useConversationHistory } from './useConversationHistory';
import { useOutgoingMessages } from './useOutgoingMessages';

export { shouldMarkConversationRead };

export interface UseChatReturn {
  messages: IMessageDTO[];
  isLoading: boolean;
  isSending: boolean;
  error: string | null;
  sendMessage: (text: string, attachmentFile?: File) => Promise<boolean>;
  retryFailedMessage: (tempId: string) => Promise<boolean>;
  loadMore: () => Promise<void>;
  hasMore: boolean;
  /** True when a loadMore() is in progress (prepends older msgs — don't auto-scroll) */
  isLoadingMore: boolean;
  retry: () => Promise<void>;
  isOtherTyping: boolean;
  isCounterpartyOnline: boolean;
  sendTyping: (receiverId: string, isTyping: boolean) => void;
}

export function useChat(...args: Parameters<typeof useConversationHistory>): UseChatReturn {
    const conversationHistoryState = useConversationHistory(...args);
    const outgoingMessagesState = useOutgoingMessages(conversationHistoryState);
    const {
        messages, isLoading, isSending, isLoadingMore, error, hasMore, latestCreatedAtRef,
        isOtherTyping, isCounterpartyOnline, sendTyping, loadInitial, loadMore,
    } = conversationHistoryState;
    const { sendMessage, retryFailedMessage } = outgoingMessagesState;

  /* Initial load */
  useEffect(() => {
    latestCreatedAtRef.current = undefined;
    void (async () => { await loadInitial(); })();
  }, [latestCreatedAtRef, loadInitial]);

  return {
    messages,
    isLoading,
    isSending,
    isLoadingMore,
    error,
    sendMessage,
    retryFailedMessage,
    loadMore,
    hasMore,
    retry: loadInitial,
    isOtherTyping,
    isCounterpartyOnline,
    sendTyping,
  };
}
