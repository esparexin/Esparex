import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../../../providers/AuthProvider';
import { useProfile } from './useProfile';
import { ProfileStackParamList, ROUTES } from '../../../../navigation/routes';
import { MenuItem } from '../components/ProfileMenuSection';

export type Props = NativeStackScreenProps<ProfileStackParamList, typeof ROUTES.PROFILE_OVERVIEW>;

export function useProfileMenu({ navigation }: Props) {

  const { status: authStatus } = useAuth();
  const { data: profile, isLoading, isError, refetch, isRefetching } = useProfile();

  const isBusinessUser = profile?.userType === 'business' || Boolean(profile?.businessId);

  const activityItems: MenuItem[] = [
    {
      id: 'my-listings',
      label: 'My Ads & Listings',
      subtitle: 'Manage active, pending, and sold ads',
      icon: 'Package',
      onPress: () => navigation.navigate(ROUTES.MY_LISTINGS),
    },
    {
      id: 'saved-ads',
      label: 'Saved Ads & Favorites',
      subtitle: 'Items you have bookmarked',
      icon: 'Heart',
      onPress: () => navigation.navigate(ROUTES.SAVED_ADS),
    },
    {
      id: 'smart-alerts',
      label: 'Smart Search Alerts',
      subtitle: 'Get notified for newly listed items',
      icon: 'Bell',
      onPress: () => navigation.navigate(ROUTES.SMART_ALERTS),
    },
  ];

  const businessAndPlansItems: MenuItem[] = [
    {
      id: 'business-hub',
      label: isBusinessUser ? 'Business Profile & Status' : 'Register as Business',
      subtitle: isBusinessUser ? 'View store profile and verified status' : 'Grow your sales with a verified business account',
      icon: 'Building2',
      onPress: () =>
        navigation.navigate(isBusinessUser ? ROUTES.BUSINESS_STATUS : ROUTES.BUSINESS_REGISTRATION),
    },
    {
      id: 'plans-wallet',
      label: 'Ad Credits & Plans',
      subtitle: 'Top up ad posting balance and featured slots',
      icon: 'CreditCard',
      onPress: () => navigation.navigate(ROUTES.PLAN_SELECTION),
    },
    {
      id: 'transaction-history',
      label: 'Purchase History',
      subtitle: 'View invoices and payment receipts',
      icon: 'FileText',
      onPress: () => navigation.navigate(ROUTES.TRANSACTION_HISTORY),
    },
  ];

  const settingsItems: MenuItem[] = [
    {
      id: 'account-settings',
      label: 'Account Settings',
      subtitle: 'Notification preferences and sign out',
      icon: 'Settings',
      onPress: () => navigation.navigate(ROUTES.PROFILE_SETTINGS),
    },
    {
      id: 'terms-privacy',
      label: 'Terms & Privacy Policy',
      subtitle: 'Legal compliance and user protection',
      icon: 'Shield',
      onPress: () => navigation.navigate(ROUTES.TERMS_AND_PRIVACY),
    },
  ];

    return {
        navigation, authStatus, profile, isLoading, isError, refetch, isRefetching, activityItems,
        businessAndPlansItems, settingsItems,
    };
}
