import { View, TouchableOpacity } from 'react-native';
import { Screen, Container, AppText, Avatar, Card, AppIcon, AppButton } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { navigate } from '../../../../navigation/navigationRef';
import { ROUTES } from '../../../../navigation/routes';
import { useProfileMenu } from '../hooks/useProfileMenu';

export function renderProfileSignIn(profileMenuState: ReturnType<typeof useProfileMenu>) {
    const { navigation } = profileMenuState;
    return (
        <Screen edges={['top', 'left', 'right']}>
          <Container className="flex-1 p-4">
            <View className="px-2 pt-2 pb-4">
              <AppText variant="h2" className="font-bold text-foreground">
                My Profile
              </AppText>
            </View>

            <Card className="p-6 mb-4 items-center">
              <Avatar fallback="GU" size="lg" className="mb-3" />
              <AppText variant="h2" className="font-bold text-foreground text-center">
                Welcome to Esparex
              </AppText>
              <AppText variant="body" className="text-foreground-secondary mt-1 text-center mb-5">
                Sign in to manage your listings, view saved items, and access account settings.
              </AppText>
              <AppButton
                label="Sign In / Register"
                onPress={() => navigate(ROUTES.AUTH_STACK)}
                className="w-full"
                accessibilityLabel="Sign in to your account"
              />
            </Card>

            <TouchableOpacity
              onPress={() => navigation.navigate(ROUTES.TERMS_AND_PRIVACY)}
              accessibilityLabel="View terms of service and privacy policy"
              accessibilityRole="button"
            >
              <Card className="p-4">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center">
                    <AppIcon name="Shield" size={18} color={base.slate[500]} />
                    <AppText variant="body" className="font-semibold text-foreground ml-2.5">
                      Terms of Service &amp; Privacy Policy
                    </AppText>
                  </View>
                  <AppIcon name="ChevronRight" size={18} color={base.slate[400]} />
                </View>
              </Card>
            </TouchableOpacity>
          </Container>
        </Screen>
    );
}
