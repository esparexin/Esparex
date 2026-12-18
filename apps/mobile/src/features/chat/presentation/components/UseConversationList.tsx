import { useState, useCallback, useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { AppText, Card, AppIcon } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { useAuth } from '../../../../providers/AuthProvider';
import { useConversations } from '../hooks/useConversations';
import { IConversationDTO } from '@esparex/contracts';
import { formatAppDate } from '@esparex/shared';

const styles = StyleSheet.create({
  thumbnail: { width: 48, height: 48, borderRadius: 8 },
});

export interface ConversationListScreenProps {
  onSelectConversation?: (conversationId: string) => void;
}

export function useConversationList({
  onSelectConversation,
}: ConversationListScreenProps) {

  const [searchQuery, setSearchQuery] = useState('');
  const { status: authStatus } = useAuth();
  const { data: conversations, isLoading, isError, refetch, isRefetching } = useConversations();

  const filteredConversations = useMemo(() => {
    if (!conversations) return [];
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) return conversations;
    return conversations.filter((item) => {
      const otherName = (item.seller.name || item.buyer.name || '').toLowerCase();
      const adTitle = (item.ad?.title || '').toLowerCase();
      const lastMsg = (item.lastMessage || '').toLowerCase();
      return otherName.includes(trimmed) || adTitle.includes(trimmed) || lastMsg.includes(trimmed);
    });
  }, [conversations, searchQuery]);

  const renderConversationItem = useCallback(
    ({ item }: { item: IConversationDTO }) => {
      const otherParticipant = item.seller.name || item.buyer.name || 'Chat User';
      const unreadCount = item.unreadBuyer || item.unreadSeller || 0;
      const formattedDate = item.lastMessageAt
        ? formatAppDate(item.lastMessageAt, {
            month: 'short',
            day: 'numeric',
          })
        : '';

      return (
        <Card className="mb-3 p-4 bg-card border-border">
          <TouchableOpacity
            onPress={() => onSelectConversation?.(item.id)}
            className="flex-row items-center justify-between"
            accessibilityRole="button"
            accessibilityLabel={`Conversation with ${otherParticipant}`}
          >
            <View className="flex-row items-center flex-1">
              <View className="relative">
                {item.ad?.thumbnail ? (
                  <Image
                    source={{ uri: item.ad.thumbnail }}
                    style={styles.thumbnail}
                    contentFit="cover"
                    transition={200}
                    accessibilityLabel={item.ad.title || 'Listing thumbnail'}
                  />
                ) : (
                  <View className="w-12 h-12 rounded-xl bg-muted items-center justify-center">
                    <AppIcon name="MessageSquare" size={20} color={base.brand[500]} />
                  </View>
                )}
                {unreadCount > 0 && (
                  <View className="absolute -top-1 -right-1 bg-brand-600 rounded-full w-5 h-5 items-center justify-center border-2 border-card">
                    <AppText variant="tiny" className="text-white font-bold">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </AppText>
                  </View>
                )}
              </View>

              <View className="ml-3 flex-1">
                <View className="flex-row justify-between items-center mb-1">
                  <AppText variant="body" className="font-bold text-foreground" numberOfLines={1}>
                    {otherParticipant}
                  </AppText>
                  <AppText variant="caption" className="text-foreground-secondary">
                    {formattedDate}
                  </AppText>
                </View>

                <AppText variant="caption" className="text-foreground-secondary font-medium" numberOfLines={1}>
                  {item.ad?.title || 'General Inquiry'}
                </AppText>

                <AppText
                  variant="caption"
                  className="text-foreground-secondary"
                  numberOfLines={1}
                >
                  {item.lastMessage || 'No messages yet'}
                </AppText>
              </View>
            </View>

            <AppIcon name="ChevronRight" size={18} color={base.slate[500]} />
          </TouchableOpacity>
        </Card>
      );
    },
    [onSelectConversation]
  );

    return {
        searchQuery, setSearchQuery, authStatus, conversations, isLoading, isError, refetch,
        isRefetching, filteredConversations, renderConversationItem,
    };
}
