import { View, ScrollView, Switch, TouchableOpacity, StyleSheet } from 'react-native';
import { Screen, Container, AppText, AppIcon, AppButton } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { EditProfileModal } from '../components/EditProfileModal';
import { AccountHeader } from '../../../common/components/AccountHeader';
import { ErrorState } from '../../../common/components/ErrorState';
import { type Props, useAccountSettings } from '../hooks/useAccountSettings';

export const SettingsScreen = (props: Props) => {
    const accountSettingsState = useAccountSettings(props);
    const {
        navigation, profile, isError, refetch, updateProfileMutation, authStatus, isEditModalOpen,
        setIsEditModalOpen, notificationsEnabled, handleToggleNotifications, handleUpdateProfile,
        handleLogoutPress,
    } = accountSettingsState;

  if (isError) {
    return (
      <Screen>
        <ErrorState onRetry={refetch} />
      </Screen>
    );
  }

  // SettingsScreen is always accessed from an authenticated profile navigator;
  // guard anonymous state defensively to prevent blank renders on deep link entry.
  if (authStatus === 'anonymous') {
    return null;
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
      <Container className="flex-1 bg-background">
        <AccountHeader title="Settings" onBack={() => navigation.goBack()} />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Account profile */}
          <View className="py-4 border-b border-border">
            <View className="flex-row items-center justify-between flex-wrap mb-2">
              <AppText variant="h3" className="font-bold text-foreground">
                Account Information
              </AppText>
              <TouchableOpacity
                onPress={() => setIsEditModalOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
                className="min-h-[44px] flex-row items-center bg-muted px-3 py-1.5 rounded-full"
              >
                <AppIcon name="User" size={14} color={base.brand[500]} />
                <AppText variant="caption" className="font-semibold text-brand-700 ml-1">
                  Edit
                </AppText>
              </TouchableOpacity>
            </View>

            <View className="py-2 border-b border-border">
              <AppText variant="caption" className="text-foreground-secondary">
                Name
              </AppText>
              <AppText variant="body" className="font-medium text-foreground">
                {profile?.name || 'Not provided'}
              </AppText>
            </View>

            <View className="py-2">
              <AppText variant="caption" className="text-foreground-secondary">
                Email
              </AppText>
              <AppText variant="body" className="font-medium text-foreground">
                {profile?.email || 'Not provided'}
              </AppText>
            </View>
          </View>

          {/* Preferences */}
          <View className="py-4 border-b border-border">
            <AppText variant="h3" className="font-bold text-foreground mb-3">
              Notification Settings
            </AppText>

            <View className="flex-row items-center justify-between py-3">
              <View className="flex-1 mr-4">
                <AppText variant="body" className="font-medium text-foreground">
                  Push notifications
                </AppText>
                <AppText variant="caption" className="text-foreground-secondary">
                  Receive instant chat, listing updates & account alerts
                </AppText>
              </View>
              <Switch
                accessibilityLabel="Push notifications"
                hitSlop={8}
                value={notificationsEnabled}
                onValueChange={handleToggleNotifications}
                trackColor={{ false: base.slate[300], true: base.brand[400] }}
              />
            </View>
          </View>

          {/* Danger Zone / Logout */}
          <View className="py-4 border-b border-border">
            <AppText variant="h3" className="font-bold text-foreground mb-3">
              Account Actions
            </AppText>
            <AppButton variant="destructive" label="Sign Out" onPress={handleLogoutPress} />
          </View>
        </ScrollView>

        <EditProfileModal
          visible={isEditModalOpen}
          user={profile}
          isSaving={updateProfileMutation.isPending}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleUpdateProfile}
        />
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16 },
});
