import React from 'react';
import { View, FlatList, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { Screen, Container, AppText, AppButton, AppInput, AppIcon } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { navigate } from '../../../../navigation/navigationRef';
import { ROUTES } from '../../../../navigation/routes';
import { ErrorState } from '../../../common/components/ErrorState';
import { type ConversationListScreenProps, useConversationList } from '../components/UseConversationList';

export const ConversationListScreen: React.FC<ConversationListScreenProps> = (...args: Parameters<typeof useConversationList>) => {
    const conversationListState = useConversationList(...args);
    const {
        searchQuery, setSearchQuery, authStatus, conversations, isLoading, isError, refetch,
        isRefetching, filteredConversations, renderConversationItem,
    } = conversationListState;

  if (authStatus === 'anonymous') {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <Container className="flex-1 justify-center items-center px-6 bg-background">
          <View className="w-16 h-16 rounded-full bg-muted items-center justify-center mb-4">
            <AppIcon name="MessageSquare" size={32} color={base.brand[500]} />
          </View>
          <AppText variant="h2" className="font-bold text-foreground text-center mb-2">
            Your Conversations
          </AppText>
          <AppText variant="body" className="text-foreground-secondary text-center mb-6">
            Sign in to view your messages and chat directly with buyers and sellers.
          </AppText>
          <AppButton
            label="Sign In / Register"
            onPress={() => navigate(ROUTES.AUTH_STACK)}
            className="w-full"
            accessibilityLabel="Sign in to view messages"
          />
        </Container>
      </Screen>
    );
  }

  if (isError) {
    return (
      <Screen>
        <ErrorState onRetry={refetch} />
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
      <Container className="flex-1 bg-background p-4">
        {/* Header */}
        <View className="mb-3">
          <AppText variant="h2" className="font-bold text-foreground">
            Messages & Chats
          </AppText>
        </View>

        {/* Search Conversations Input */}
        {(conversations && conversations.length > 0) || searchQuery ? (
          <View className="mb-3">
            <AppInput
              placeholder="Search chats, sellers, or parts…"
              value={searchQuery}
              onChangeText={setSearchQuery}
              leftIcon={<AppIcon name="Search" size={16} color={base.slate[500]} />}
              rightIcon={
                searchQuery ? (
                  <TouchableOpacity
                    onPress={() => setSearchQuery('')}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityRole="button"
                    accessibilityLabel="Clear search query"
                  >
                    <AppIcon name="X" size={14} color={base.slate[500]} />
                  </TouchableOpacity>
                ) : undefined
              }
              accessibilityLabel="Search conversations input"
            />
          </View>
        ) : null}

        {/* Conversation List */}
        <FlatList
          data={filteredConversations}
          keyExtractor={(item) => item.id}
          renderItem={renderConversationItem}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={base.brand[500]} />}
          ListEmptyComponent={
            !isLoading ? (
              <View className="items-center justify-center py-16 px-4">
                <View className="w-16 h-16 rounded-full bg-muted items-center justify-center mb-4">
                  <AppIcon name="MessageSquare" size={28} color={base.slate[500]} />
                </View>
                <AppText variant="h3" className="font-bold text-foreground mb-1">
                  {searchQuery ? 'No Chats Found' : 'No Messages Yet'}
                </AppText>
                <AppText variant="caption" className="text-foreground-secondary text-center">
                  {searchQuery
                    ? `No conversations match "${searchQuery}".`
                    : 'Start inquiring about spare parts or listings to see your chats here.'}
                </AppText>
              </View>
            ) : null
          }
        />
      </Container>
    </Screen>
  );
}

export const styles = StyleSheet.create({
  thumbnail: { width: 48, height: 48, borderRadius: 8 },
});
