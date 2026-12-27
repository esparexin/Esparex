import { View, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';
import { Screen, Container, AppText, Avatar, Card, AppIcon, Badge } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { ErrorState } from '../../../common/components/ErrorState';
import { ROUTES } from '../../../../navigation/routes';
import { ProfileMenuSection } from '../components/ProfileMenuSection';
import { type Props, useProfileMenu } from '../hooks/useProfileMenu';
import { renderProfileSignIn } from '../components/RenderProfileSignIn';

export const ProfileScreen = (props: Props) => {
    const profileMenuState = useProfileMenu(props);
    const {
        navigation, authStatus, profile, isLoading, isError, refetch, isRefetching, activityItems,
        businessAndPlansItems, settingsItems,
    } = profileMenuState;

  if (authStatus === 'anonymous') {
    return (
      renderProfileSignIn(profileMenuState)
    );
  }

  if (isError) {
    return (
      <Screen>
        <ErrorState onRetry={refetch} />
      </Screen>
    );
  }

  if (isLoading && !profile) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <Container className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color={base.brand[500]} />
        </Container>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
      <Container className="flex-1">
        {/* Top Header */}
        <View className="flex-row items-center justify-between px-4 pt-2 pb-1">
          <AppText variant="h2" className="font-bold text-foreground">
            My Profile
          </AppText>
          <TouchableOpacity
            onPress={() => navigation.navigate(ROUTES.PROFILE_SETTINGS)}
            accessibilityLabel="Open settings"
            accessibilityRole="button"
            className="min-w-[44px] min-h-[44px] items-center justify-center"
          >
            <AppIcon name="Settings" size={22} color={base.slate[500]} />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={base.brand[500]} />
          }
          contentContainerStyle={styles.scrollContent}
        >
          {/* User Profile Card */}
          <Card className="p-4 mb-4 flex-row items-center rounded-2xl border border-primary/20 bg-primary/5">
            <Avatar
              src={profile?.profilePhoto}
              fallback={profile?.name ? profile.name.substring(0, 2).toUpperCase() : 'US'}
              size="lg"
              className="mr-3.5"
            />
            <View className="flex-1">
              <AppText variant="h3" className="font-bold text-foreground">
                {profile?.name || 'Esparex User'}
              </AppText>
              <AppText variant="caption" className="text-foreground-secondary mt-0.5">
                {profile?.mobile || profile?.email || 'No contact provided'}
              </AppText>

              <View className="flex-row gap-1.5 mt-2 flex-wrap items-center">
                {profile?.isPhoneVerified && (
                  <View className="flex-row items-center bg-success/10 px-2 py-0.5 rounded-full border border-success/30">
                    <AppIcon name="CheckCircle2" size={10} color={base.success} />
                    <AppText variant="tiny" className="text-success-dark font-semibold ml-1">
                      Verified
                    </AppText>
                  </View>
                )}
                {profile?.userType && (
                  <Badge
                    label={profile.userType.toUpperCase()}
                    variant={profile.userType === 'business' ? 'warning' : 'default'}
                  />
                )}
              </View>
            </View>
          </Card>

          {/* Activity Section */}
          <ProfileMenuSection title="My Activity" items={activityItems} />

          {/* Business & Plans Section */}
          <ProfileMenuSection title="Business & Plans" items={businessAndPlansItems} />

          {/* Settings & Legal Section */}
          <ProfileMenuSection title="Preferences & Legal" items={settingsItems} />
        </ScrollView>
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16 },
});
