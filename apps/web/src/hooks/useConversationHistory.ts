'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { chatApi } from "@/lib/api/chatApi";
import { dispatchChatInboxUpdated } from '@/lib/chatEvents';
import { useChatSocketEngine, withDeliveryStatus, shouldMarkConversationRead } from './useChatSocketEngine';
import { useChatPollingEngine } from './useChatPollingEngine';
import type { IMessageDTO } from "@esparex/contracts";

interface UseChatOptions {
  conversationId: string;
  currentUserId: string;
  counterpartyUserId?: string;
  /** Called when the server reports the conversation state changed mid-session */
  onConversationStateChange?: (state: { isAdClosed: boolean; isBlocked: boolean }) => void;
}

export function useConversationHistory({
  conversationId,
  currentUserId,
  counterpartyUserId,
  onConversationStateChange,
}: UseChatOptions) {

  const [messages, setMessages] = useState<IMessageDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [oldestCursor, setOldestCursor] = useState<string | undefined>(undefined);

  const latestCreatedAtRef = useRef<string | undefined>(undefined);
  const onConversationStateChangeRef = useRef(onConversationStateChange);

  useEffect(() => {
    onConversationStateChangeRef.current = onConversationStateChange;
  }, [onConversationStateChange]);

  const { socketConnected, isOtherTyping, isCounterpartyOnline, sendTyping } = useChatSocketEngine({
    conversationId,
    currentUserId,
    counterpartyUserId,
    setMessages,
    latestCreatedAtRef,
  });

  useChatPollingEngine({
    conversationId,
    currentUserId,
    socketConnected,
    latestCreatedAtRef,
    onConversationStateChangeRef,
    setMessages,
  });

  /* Initial load */
  const loadInitial = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await chatApi.messages(conversationId);
      const rawMsgs = res.data ?? [];
      const msgs = rawMsgs.map((m) => withDeliveryStatus(m, currentUserId));
      const seen = new Set<string>();
      const uniqueMsgs = msgs.filter((m) => {
        if (!m.id || seen.has(m.id)) return false;
        seen.add(m.id);
        return true;
      });
      setMessages(uniqueMsgs);
      setHasMore(!!res.nextCursor);
      setOldestCursor(res.nextCursor);
      if (uniqueMsgs.length > 0) {
        latestCreatedAtRef.current = uniqueMsgs[uniqueMsgs.length - 1]?.createdAt;
      } else {
        latestCreatedAtRef.current = undefined;
      }
      if (shouldMarkConversationRead(uniqueMsgs, currentUserId)) {
        await chatApi.markRead(conversationId).catch(() => {});
        dispatchChatInboxUpdated();
      }
    } catch {
      setError('Failed to load messages');
    } finally {
      setIsLoading(false);
    }
  }, [conversationId, currentUserId]);

  /* Load more (older messages) */
  const loadMore = useCallback(async () => {
    if (!hasMore || !oldestCursor || isLoadingMore) return;
    try {
      setIsLoadingMore(true);
      const res = await chatApi.messages(conversationId, oldestCursor);
      const olderRaw = res.data ?? [];
      const older = olderRaw.map((m) => withDeliveryStatus(m, currentUserId));
      setMessages((prev) => {
        const map = new Map<string, IMessageDTO>();
        for (const m of older) if (m.id) map.set(m.id, m);
        for (const m of prev) if (m.id) map.set(m.id, m);
        return Array.from(map.values());
      });
      setHasMore(!!res.nextCursor);
      setOldestCursor(res.nextCursor);
    } catch {
      setError('Failed to load more messages');
    } finally {
      setIsLoadingMore(false);
    }
  }, [conversationId, currentUserId, hasMore, oldestCursor, isLoadingMore]);

    return {
        conversationId, currentUserId, messages, setMessages, isLoading, isSending, setIsSending,
        isLoadingMore, error, setError, hasMore, latestCreatedAtRef, isOtherTyping,
        isCounterpartyOnline, sendTyping, loadInitial, loadMore,
    };
}
