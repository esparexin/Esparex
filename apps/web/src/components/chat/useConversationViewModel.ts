'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useChat } from '@/hooks/useChat';
import { useChatAutoScroll } from '@/hooks/useChatAutoScroll';
import { buildPublicListingDetailRoute } from '@/lib/publicListingRoutes';
import { buildChatInboxRoute, resolveChatInboxView, resolveChatReturnTo } from '@/lib/chatUiRoutes';
import { decodeHtmlEntities } from "@/lib/formatters";
import type { IConversationDTO } from "@esparex/contracts";

interface ConversationViewProps {
  conversation: IConversationDTO;
  currentUserId: string;
  embedded?: boolean;
}

export function useConversationViewModel({ conversation, currentUserId, embedded = false }: ConversationViewProps) {

  const router = useRouter();
  const searchParams = useSearchParams();
  const isBuyer = conversation.buyer.id === currentUserId;
  const [showSafetyTips, setShowSafetyTips] = useState(true);
  const [quickReplyText, setQuickReplyText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const otherPartyName = isBuyer ? conversation.seller.name : conversation.buyer.name;
  const cleanAdTitle = decodeHtmlEntities(conversation.ad.title);
  const inboxView = resolveChatInboxView(searchParams.get('view'));
  const defaultReturnTo = buildChatInboxRoute(inboxView);
  const returnTo = resolveChatReturnTo(searchParams.get('returnTo'), defaultReturnTo);
  const listingHref = conversation.ad.id
    ? buildPublicListingDetailRoute({
      id: conversation.ad.id,
      listingType: conversation.ad.listingType,
      seoSlug: conversation.ad.seoSlug,
      title: cleanAdTitle,
    })
    : null;
  const backLabel = returnTo === defaultReturnTo
    ? inboxView === 'archived' ? 'Archived' : 'Inbox'
    : 'Back';

  // Local override so block/hide actions immediately update UI without a full page reload
  const [localBlocked, setLocalBlocked] = useState(false);
  const [localAdClosed, setLocalAdClosed] = useState(false);
  const [archivedOverride, setArchivedOverride] = useState<boolean | null>(null);
  const [localHidden, setLocalHidden] = useState(false);

  const isBlocked = localBlocked || conversation.isBlocked;
  const isAdClosed = localAdClosed || conversation.isAdClosed;
  const isArchived = archivedOverride ?? Boolean(conversation.isArchivedForViewer);
  const isReadOnly = isBlocked || isAdClosed;
  const readOnlyReason: 'sold' | 'expired' | 'blocked' | 'admin' = isBlocked
    ? 'blocked'
    : isAdClosed
      ? 'expired'
      : 'admin';

  const handleActionComplete = (action: 'block' | 'hide' | 'restore') => {
    if (action === 'block') setLocalBlocked(true);
    if (action === 'hide') {
      setArchivedOverride(true);
      setLocalHidden(true);
    }
    if (action === 'restore') {
      setArchivedOverride(false);
      setLocalHidden(false);
    }
  };

  useEffect(() => {
    if (localHidden) {
      router.push(buildChatInboxRoute('archived'));
    }
  }, [localHidden, router]);

  const counterpartyUserId = isBuyer ? conversation.seller.id : conversation.buyer.id;

  const {
    messages,
    isLoading,
    isSending,
    isLoadingMore,
    error,
    sendMessage,
    retryFailedMessage,
    loadMore,
    hasMore,
    retry,
    isOtherTyping,
    isCounterpartyOnline,
    sendTyping,
  } = useChat({
    conversationId: conversation.id,
    currentUserId,
    counterpartyUserId,
    onConversationStateChange: ({ isAdClosed: nextAdClosed, isBlocked: nextBlocked }) => {
      if (nextBlocked) setLocalBlocked(true);
      if (nextAdClosed) setLocalAdClosed(true);
    },
  });

  const { handleLoadMore, markUserSent, clearUserSent } = useChatAutoScroll({
    messagesContainerRef,
    messageCount: messages.length,
    isLoadingMore,
    isOtherTyping,
  });

  const handleSend = async (text: string, attachmentFile?: File) => {
    markUserSent();
    const success = await sendMessage(text, attachmentFile);
    if (success) {
      setQuickReplyText('');
      sendTyping(counterpartyUserId, false);
    } else {
      clearUserSent();
    }
    return success;
  };

  const handleQuickReply = (text: string) => {
    setQuickReplyText(text);
  };

  const handleTypingChange = (isTyping: boolean) => {
    sendTyping(counterpartyUserId, isTyping);
  };

    return {
        conversation, currentUserId, embedded, showSafetyTips, setShowSafetyTips, quickReplyText,
        setQuickReplyText, bottomRef, messagesContainerRef, otherPartyName, cleanAdTitle, inboxView,
        returnTo, listingHref, backLabel, isArchived, isReadOnly, readOnlyReason, handleActionComplete,
        messages, isLoading, isSending, isLoadingMore, error, retryFailedMessage, loadMore, hasMore,
        retry, isOtherTyping, isCounterpartyOnline, handleLoadMore, handleSend, handleQuickReply,
        handleTypingChange,
    };
}
