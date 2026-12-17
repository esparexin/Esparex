'use client';
import { useConversationFilters } from './useConversationFilters';

export function renderChatFilters(conversationFiltersState: NonNullable<ReturnType<typeof useConversationFilters>>) {
    const { activeTab, handleTabChange } = conversationFiltersState;
    return (
        <div className="chat-list__toolbar" role="tablist" aria-label="Conversation views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'active'}
            className={`chat-list__view-toggle ${activeTab === 'active' ? 'is-active' : ''}`}
            onClick={() => handleTabChange('active')}
          >
            Inbox
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'unread'}
            className={`chat-list__view-toggle ${activeTab === 'unread' ? 'is-active' : ''}`}
            onClick={() => handleTabChange('unread')}
          >
            Unread
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'archived'}
            className={`chat-list__view-toggle ${activeTab === 'archived' ? 'is-active' : ''}`}
            onClick={() => handleTabChange('archived')}
          >
            Archived
          </button>
        </div>
    );
}
