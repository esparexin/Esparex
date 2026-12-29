'use client';

import { useEffect, useState } from 'react';
import { useChatInboxQuery } from './queries/useChatInboxQuery';
import { CHAT_INBOX_UPDATED_EVENT } from '@/lib/chatEvents';
import type { IConversationDTO } from "@esparex/contracts";

const POLL_INTERVAL_MS = 30_000;

export function chatBadge(count: number) {
  if (count <= 0) return undefined;
  return count > 99 ? "99+" : count;
}

function getUnreadCount(conversations: IConversationDTO[], currentUserId?: string | null): number {
  if (!currentUserId) return 0;

  return conversations.reduce((total, conversation) => {
    const isBuyer = conversation.buyer.id === currentUserId;
    const unread = isBuyer ? conversation.unreadBuyer : conversation.unreadSeller;
    return total + unread;
  }, 0);
}

export function useChatUnreadCount(currentUserId?: string | null, enabled = true): number {
  const readInbox = useChatInboxQuery();
  const [inbox, setInbox] = useState<{ owner: string; count: number }>();

  useEffect(() => {
    if (!enabled || !currentUserId) {
      return undefined;
    }

    let cancelled = false;

    const loadUnreadCount = async () => {
      try {
        const response = await readInbox(currentUserId, 'active');
        if (!cancelled) {
          setInbox({ owner: currentUserId, count: getUnreadCount(response.data ?? [], currentUserId) });
        }
      } catch {
        if (!cancelled) {
          setInbox(undefined);
        }
      }
    };

    void loadUnreadCount();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        void loadUnreadCount();
      }
    }, POLL_INTERVAL_MS);

    const handleInboxUpdated = () => {
      void loadUnreadCount();
    };

    window.addEventListener(CHAT_INBOX_UPDATED_EVENT, handleInboxUpdated);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener(CHAT_INBOX_UPDATED_EVENT, handleInboxUpdated);
    };
  }, [currentUserId, enabled, readInbox]);

  // Return 0 when disabled or not logged in — avoids setState-in-effect for the reset case.
  return enabled && inbox && inbox.owner === currentUserId ? inbox.count : 0;
}
