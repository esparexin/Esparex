import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useProfile } from './useProfile';
import { useUpdateProfile } from './useUpdateProfile';
import { useAuth } from '../../../../providers/AuthProvider';
import { ProfileStackParamList, ROUTES } from '../../../../navigation/routes';

export type Props = NativeStackScreenProps<ProfileStackParamList, typeof ROUTES.PROFILE_SETTINGS>;

export function useAccountSettings({ navigation }: Props) {

  const { data: profile, isError, refetch } = useProfile();
  const updateProfileMutation = useUpdateProfile();
  const { logout, status: authStatus } = useAuth();

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    profile?.notificationSettings?.enabled ??
      (profile?.notificationSettings?.pushNotifications !== false)
  );

  const handleToggleNotifications = useCallback(
    (value: boolean) => {
      setNotificationsEnabled(value);
      updateProfileMutation.mutate({
        notificationSettings: {
          enabled: value,
        },
      });
    },
    [updateProfileMutation]
  );

  const handleUpdateProfile = useCallback(
    (payload: { name?: string; email?: string }) => {
      updateProfileMutation.mutate(payload, {
        onSuccess: () => setIsEditModalOpen(false),
      });
    },
    [updateProfileMutation]
  );

  const handleLogoutPress = useCallback(() => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of your Esparex account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => logout(),
      },
    ]);
  }, [logout]);

    return {
        navigation, profile, isError, refetch, updateProfileMutation, authStatus, isEditModalOpen,
        setIsEditModalOpen, notificationsEnabled, handleToggleNotifications, handleUpdateProfile,
        handleLogoutPress,
    };
}
