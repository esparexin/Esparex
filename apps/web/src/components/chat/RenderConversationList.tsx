'use client';
import Link from 'next/link';
import { MessageCircle } from "@esparex/ui";
import { useConversationFilters } from './useConversationFilters';

export function renderConversationList(conversationFiltersState: NonNullable<ReturnType<typeof useConversationFilters>>) {
    const { searchQuery, activeTab } = conversationFiltersState;
    return (
        <div className="flex flex-col items-center justify-center p-8 text-center bg-background min-h-[360px]">
          {/* Sparkle Chat Bubble Graphic */}
          <div className="mb-3 flex items-center justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted border border-border text-foreground-subtle">
              <MessageCircle className="h-8 w-8" />
            </div>
          </div>

          <h3 className="text-h4 font-bold text-foreground">
            {searchQuery
              ? `No conversations match "${searchQuery}"`
              : activeTab === 'unread'
                ? 'No unread messages'
                : activeTab === 'archived'
                  ? 'No archived conversations'
                  : 'No conversations yet'}
          </h3>
          <p className="mt-1 text-caption text-foreground-subtle max-w-xs leading-relaxed">
            {searchQuery
              ? 'Try searching with another keyword'
              : 'Messages with buyers and sellers will appear here'}
          </p>

          {!searchQuery && activeTab === 'active' && (
            <Link
              href="/browse"
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-primary bg-background px-4 py-2 text-body font-semibold text-primary hover:bg-muted transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
            >
              <span>💬</span>
              <span>Browse Listings</span>
            </Link>
          )}
        </div>
    );
}
