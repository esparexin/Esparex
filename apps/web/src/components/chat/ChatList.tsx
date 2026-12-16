'use client';
import { buildChatConversationRoute } from '@/lib/chatUiRoutes';
import { Skeleton, Search } from "@esparex/ui";
import { ConversationCard } from './ConversationCard';
import { type ChatListProps, useConversationFilters } from './useConversationFilters';
import { renderChatFilters } from './RenderChatFilters';
import { renderConversationList } from './RenderConversationList';

export function ChatList(props: ChatListProps) {
    const conversationFiltersState = useConversationFilters(props);
    const {
        currentUserId, activeConversationId, conversationHrefBuilder, isRestoringId, actionError,
        setActionError, searchQuery, setSearchQuery, fetchView, isLoading, isLoadingMore, error,
        hasMore, loadMore, retry, filteredConversations, handleRestore,
    } = conversationFiltersState;

  return (
    <div className="chat-list-shell h-full min-h-0 md:max-h-[480px] flex flex-col overflow-hidden">
      {/* Search Input */}
      <div className="chat-list__search-wrap">
        <Search className="chat-list__search-icon w-4 h-4 shrink-0" aria-hidden />
        <input
          type="text"
          className="chat-list__search-input"
          placeholder="Search buyers, sellers, or items…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Search conversations"
        />
        {searchQuery && (
          <button
            type="button"
            className="chat-list__search-clear"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      {renderChatFilters(conversationFiltersState)}

      {actionError && (
        <div className="chat-list__inline-error" role="alert">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} aria-label="Dismiss">
            ✕
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="chat-list chat-list--loading p-4 space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="chat-list chat-list--error">
          <p>⚠️ {error}</p>
          <button
            type="button"
            className="chat-list__retry"
            onClick={() => {
              void retry();
            }}
          >
            Retry
          </button>
        </div>
      ) : filteredConversations.length === 0 ? (
        renderConversationList(conversationFiltersState)
      ) : (
        <div className="chat-list flex-1 min-h-0 overflow-y-auto">
          {filteredConversations.map((conv) => (
            <ConversationCard
              key={conv.id}
              conv={conv}
              currentUserId={currentUserId}
              view={fetchView}
              onRestore={handleRestore}
              isRestoring={isRestoringId === conv.id}
              href={conversationHrefBuilder ? conversationHrefBuilder(conv.id, fetchView) : buildChatConversationRoute(conv.id)}
              isActive={activeConversationId === conv.id}
            />
          ))}
          {hasMore && (
            <button
              className="chat-list__load-more"
              onClick={() => {
                void loadMore();
              }}
              disabled={isLoadingMore || Boolean(isRestoringId)}
            >
              {isLoadingMore ? 'Loading…' : 'Load more'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
