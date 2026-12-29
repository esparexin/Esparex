import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { chatApi, type ConversationListView } from '@/lib/api/chatApi';
import { CHAT_INBOX_UPDATED_EVENT } from '@/lib/chatEvents';
import { queryKeys } from './queryKeys';

// Only share outstanding first-page reads. Timers and cursor ownership stay with callers.
export function useChatInboxQuery() {
  const client = useQueryClient();
  return useCallback((userId: string, view: ConversationListView) =>
    client.fetchQuery({
      queryKey: queryKeys.chat.inbox(userId, view),
      staleTime: 0,
      gcTime: 0,
      retry: false,
      queryFn: async ({ signal }) => {
        // A notification arriving during a poll can postdate its server snapshot.
        let changed = false;
        const markChanged = () => { changed = true; };
        window.addEventListener(CHAT_INBOX_UPDATED_EVENT, markChanged);
        try {
          const page = await chatApi.list(undefined, view);
          return changed && !signal.aborted ? chatApi.list(undefined, view) : page;
        } finally {
          window.removeEventListener(CHAT_INBOX_UPDATED_EVENT, markChanged);
        }
      },
    }), [client]);
}
