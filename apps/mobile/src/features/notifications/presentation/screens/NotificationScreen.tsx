import { View, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { Screen, Container, AppText, Card, AppIcon, AppButton } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { navigate } from '../../../../navigation/navigationRef';
import { ROUTES } from '../../../../navigation/routes';
import { ErrorState } from '../../../common/components/ErrorState';
import { useNotificationFeed } from '../components/UseNotificationFeed';

export const NotificationScreen = () => {
    const notificationFeedState = useNotificationFeed();
    const {
        authStatus, notifications, isLoading, isError, refetch, isRefetching, handleMarkAllRead,
        renderNotificationItem,
    } = notificationFeedState;

  if (authStatus === 'anonymous') {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <Container className="flex-1 bg-muted p-4">
          <View className="px-2 pt-2 pb-4">
            <AppText variant="h2" className="font-bold text-foreground">
              Notifications
            </AppText>
          </View>
          <Card className="p-6 items-center">
            <View className="w-16 h-16 rounded-full bg-muted items-center justify-center mb-4">
              <AppIcon name="Bell" size={28} color={base.slate[400]} />
            </View>
            <AppText variant="h3" className="font-bold text-foreground text-center mb-1">
              Sign in to view notifications
            </AppText>
            <AppText variant="body" className="text-foreground-subtle text-center mb-5">
              Stay up to date with chat messages, ad status updates, and smart alert matches.
            </AppText>
            <AppButton
              label="Sign In / Register"
              onPress={() => navigate(ROUTES.AUTH_STACK)}
              className="w-full"
              accessibilityLabel="Sign in to view notifications"
            />
          </Card>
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

  const hasUnread = notifications?.some((n) => !n.isRead);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <Container className="flex-1 bg-background p-4">
        {/* Header */}
        <View className="flex-row items-center justify-between mb-4">
          <AppText variant="h2" className="font-bold text-foreground">
            Notifications
          </AppText>
          {hasUnread && (
            <TouchableOpacity onPress={handleMarkAllRead} className="px-3 py-1 bg-muted rounded-full">
              <AppText variant="caption" className="font-semibold text-primary">
                Mark all read
              </AppText>
            </TouchableOpacity>
          )}
        </View>

        {/* Notifications List */}
        <FlatList
          data={notifications || []}
          keyExtractor={(item) => item.id}
          renderItem={renderNotificationItem}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
          removeClippedSubviews={true}
          windowSize={5}
          maxToRenderPerBatch={8}
          initialNumToRender={10}
          ListEmptyComponent={
            !isLoading ? (
              <View className="items-center justify-center py-16 px-4">
                <View className="w-16 h-16 rounded-full bg-muted items-center justify-center mb-4">
                  <AppIcon name="Bell" size={28} color={base.slate[500]} />
                </View>
                <AppText variant="h3" className="font-bold text-foreground mb-1">
                  No Notifications
                </AppText>
                <AppText variant="caption" className="text-foreground-secondary text-center">
                  You&apos;re all caught up! Updates regarding your ads, chats, and account will appear here.
                </AppText>
              </View>
            ) : null
          }
        />
      </Container>
    </Screen>
  );
}
