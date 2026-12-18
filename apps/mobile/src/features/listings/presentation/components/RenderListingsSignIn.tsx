import { View, TouchableOpacity } from 'react-native';
import { Screen, Container, AppText, AppIcon, AppButton, Card } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { navigate } from '../../../../navigation/navigationRef';
import { ROUTES } from '../../../../navigation/routes';
import { useMyListingsScreen } from './UseMyListingsScreen';

export function renderListingsSignIn(myListingsScreenState: ReturnType<typeof useMyListingsScreen>) {
    const { onBack } = myListingsScreenState;
    return (
        <Screen edges={['top', 'left', 'right']}>
          <View className="flex-row items-center px-4 py-3 bg-card border-b border-border">
            {onBack && (
              <TouchableOpacity
                onPress={onBack}
                accessibilityLabel="Back to profile"
                accessibilityRole="button"
                className="mr-3 p-1"
              >
                <AppIcon name="ArrowLeft" size={20} color={base.brand[500]} />
              </TouchableOpacity>
            )}
            <AppText variant="h3" className="font-bold text-foreground">
              My Ads &amp; Listings
            </AppText>
          </View>
          <Container className="flex-1 bg-muted p-4">
            <Card className="p-6 items-center mt-4">
              <View className="w-16 h-16 rounded-full bg-muted items-center justify-center mb-4">
                <AppIcon name="Package" size={28} color={base.slate[500]} />
              </View>
              <AppText variant="h3" className="font-bold text-foreground text-center mb-1">
                Sign in to view your listings
              </AppText>
              <AppText variant="body" className="text-foreground-subtle text-center mb-5">
                Manage your active, pending, sold, and draft ads in one place.
              </AppText>
              <AppButton
                label="Sign In / Register"
                onPress={() => navigate(ROUTES.AUTH_STACK)}
                className="w-full"
                accessibilityLabel="Sign in to view your listings"
              />
            </Card>
          </Container>
        </Screen>
    );
}
