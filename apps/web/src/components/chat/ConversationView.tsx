'use client';
import { MessageBubble } from './MessageBubble';
import { ChatInput } from './ChatInput';
import { QuickReplies } from './QuickReplies';
import { ChatReadOnly } from './ChatReadOnly';
import { SafetyTips } from './SafetyTips';
import { DateSeparator } from './DateSeparator';
import { ConversationHeader } from './ConversationHeader';
import { MessageSquare } from "@esparex/ui";
import { useConversationViewModel } from './useConversationViewModel';

export function ConversationView(...args: Parameters<typeof useConversationViewModel>) {
    const conversationViewModelState = useConversationViewModel(...args);
    const {
        conversation, currentUserId, embedded, showSafetyTips, setShowSafetyTips, quickReplyText,
        setQuickReplyText, bottomRef, messagesContainerRef, otherPartyName, cleanAdTitle, inboxView,
        returnTo, listingHref, backLabel, isArchived, isReadOnly, readOnlyReason, handleActionComplete,
        messages, isLoading, isSending, isLoadingMore, error, retryFailedMessage, loadMore, hasMore,
        retry, isOtherTyping, isCounterpartyOnline, handleLoadMore, handleSend, handleQuickReply,
        handleTypingChange,
    } = conversationViewModelState;

  return (
    <div className={`conversation-view ${embedded ? 'conversation-view--embedded' : ''} h-full min-h-0 md:max-h-[480px] flex flex-col overflow-hidden bg-white`}>
      <ConversationHeader
        embedded={embedded}
        inboxView={inboxView}
        returnTo={returnTo}
        backLabel={backLabel}
        otherPartyName={otherPartyName}
        isCounterpartyOnline={isCounterpartyOnline}
        isOtherTyping={isOtherTyping}
        isArchived={isArchived}
        conversation={conversation}
        cleanAdTitle={cleanAdTitle}
        listingHref={listingHref}
        onActionComplete={handleActionComplete}
      />

      {/* ── Safety Tips ─────────────────────────────────────────── */}
      {showSafetyTips && (
        <SafetyTips onDismiss={() => setShowSafetyTips(false)} />
      )}

      {isArchived && (
        <div className="chat-thread-banner" role="status">
          <span>This conversation is archived. Restore it from the menu if you want it back in your inbox.</span>
        </div>
      )}

      {/* ── Message List ────────────────────────────────────────── */}
      <div className="conv-messages flex-1 min-h-0 overflow-y-auto" ref={messagesContainerRef} role="log" aria-live="polite">
        {hasMore && (
          <div className="conv-messages__load-more">
            <button
              onClick={() => {
                void handleLoadMore(loadMore);
              }}
              className="conv-messages__load-btn"
              disabled={isLoadingMore}
            >
              {isLoadingMore ? 'Loading earlier messages…' : 'Load earlier messages'}
            </button>
          </div>
        )}
        {isLoading && (
          <div className="conv-messages__loading">
            <span className="chat-spinner" aria-label="Loading…" />
          </div>
        )}
        {error && (
          <div className="conv-messages__error" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="conv-messages__retry"
              onClick={() => {
                void retry();
              }}
            >
              Retry
            </button>
          </div>
        )}
        {messages.length === 0 && !isLoading && (
          <div className="py-3 px-3 flex flex-col items-center justify-center text-center max-w-xs mx-auto shrink-0 mb-2">
            <div className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-1.5 shadow-sm border border-primary/20">
              <MessageSquare className="h-4 w-4" />
            </div>
            <h4 className="text-caption font-bold text-foreground tracking-tight">
              Start a conversation with {otherPartyName}
            </h4>
            {cleanAdTitle && (
              <p className="text-tiny text-foreground-tertiary mt-0.5 line-clamp-2 max-w-[260px] leading-tight">
                Inquiring about <span className="font-semibold text-foreground-secondary">{cleanAdTitle}</span>
              </p>
            )}
          </div>
        )}

        {Array.from(new Map(messages.map((m) => [m.id || m.tempId || m.createdAt, m])).values()).map((msg, index, arr) => {
          const msgDate = msg.createdAt.slice(0, 10);
          const prevMsgDate = index > 0 ? arr[index - 1]?.createdAt.slice(0, 10) : '';
          const showSep = msgDate !== prevMsgDate;
          const uniqueKey = msg.id || msg.tempId || `${index}`;
          return (
            <div key={uniqueKey}>
              {showSep && <DateSeparator date={msg.createdAt} />}
              <MessageBubble
                message={msg}
                isOwn={msg.senderId === currentUserId}
                onRetry={retryFailedMessage}
              />
            </div>
          );
        })}

        {isOtherTyping && (
          <div className="chat-typing-bubble" role="status" aria-label={`${otherPartyName} is typing`}>
            <span>{otherPartyName} is typing…</span>
          </div>
        )}

        <div ref={bottomRef} aria-hidden />
      </div>

      {/* ── Bottom Zone ─────────────────────────────────────────── */}
      <div className="conv-bottom shrink-0">
        {!isReadOnly && (
          <QuickReplies
            onSelect={handleQuickReply}
            disabled={isSending}
          />
        )}
        {isReadOnly ? (
          <ChatReadOnly reason={readOnlyReason} />
        ) : (
          <ChatInput
            value={quickReplyText}
            onValueChange={setQuickReplyText}
            onSend={handleSend}
            onTypingChange={handleTypingChange}
            isSending={isSending}
            disabled={isReadOnly}
          />
        )}
      </div>
    </div>
  );
}
