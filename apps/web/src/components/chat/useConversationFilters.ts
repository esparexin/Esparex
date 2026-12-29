'use client';
import { useState, useMemo } from 'react';
import { useChatList } from '@/hooks/useChatList';
import type { ConversationListView } from '@/lib/api/chatApi';
import { dispatchChatInboxUpdated } from '@/lib/chatEvents';

type FilterTab = 'active' | 'unread' | 'archived';

export interface ChatListProps {
  currentUserId: string;
  view?: ConversationListView;
  onViewChange?: (view: ConversationListView) => void;
  activeConversationId?: string;
  conversationHrefBuilder?: (conversationId: string, view: ConversationListView) => string;
}

export function useConversationFilters({
  currentUserId,
  view = 'active',
  onViewChange,
  activeConversationId,
  conversationHrefBuilder,
}: ChatListProps) {

  const [isRestoringId, setIsRestoringId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>(view === 'archived' ? 'archived' : 'active');

  const fetchView: ConversationListView = activeTab === 'archived' ? 'archived' : 'active';
  const { conversations, isLoading, isLoadingMore, error, hasMore, loadMore, retry, unhideConversation } = useChatList(currentUserId, fetchView);

  const handleTabChange = (tab: FilterTab) => {
    setActiveTab(tab);
    if (tab === 'archived') onViewChange?.('archived');
    else onViewChange?.('active');
  };

  const filteredConversations = useMemo(() => {
    let list = conversations;

    if (activeTab === 'unread') {
      list = list.filter((conv) => {
        const unreadCount = conv.buyer.id === currentUserId ? conv.unreadBuyer : conv.unreadSeller;
        return unreadCount > 0;
      });
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((conv) => {
        const other = conv.buyer.id === currentUserId ? conv.seller : conv.buyer;
        const titleMatch = conv.ad.title?.toLowerCase().includes(q);
        const nameMatch = other.name?.toLowerCase().includes(q);
        const priceMatch = String(conv.ad.price ?? '').includes(q);
        return titleMatch || nameMatch || priceMatch;
      });
    }

    // ── Sorting Governance ──────────────────────────────────────────────────────
    // 1. Open ads (isAdClosed = false) come FIRST; Closed ads (isAdClosed = true) come LAST.
    // 2. Within each group, sort by most recent chat activity (lastMessageAt / createdAt) descending.
    return [...list].sort((a, b) => {
      const aClosed = a.isAdClosed ? 1 : 0;
      const bClosed = b.isAdClosed ? 1 : 0;
      if (aClosed !== bClosed) {
        return aClosed - bClosed;
      }
      const aTime = new Date(a.lastMessageAt || a.updatedAt || a.createdAt || 0).getTime();
      const bTime = new Date(b.lastMessageAt || b.updatedAt || b.createdAt || 0).getTime();
      return bTime - aTime;
    });
  }, [conversations, activeTab, searchQuery, currentUserId]);

  const handleRestore = async (conversationId: string) => {
    try {
      setActionError(null);
      setIsRestoringId(conversationId);
      await unhideConversation(conversationId);
      dispatchChatInboxUpdated();
    } catch {
      setActionError('Failed to restore conversation. Please try again.');
    } finally {
      setIsRestoringId(null);
    }
  };

    return {
        currentUserId, activeConversationId, conversationHrefBuilder, isRestoringId, actionError,
        setActionError, searchQuery, setSearchQuery, activeTab, fetchView, isLoading, isLoadingMore,
        error, hasMore, loadMore, retry, handleTabChange, filteredConversations, handleRestore,
    };
}
