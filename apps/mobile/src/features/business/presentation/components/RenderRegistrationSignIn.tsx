import { View, TouchableOpacity } from 'react-native';
import { Screen, AppText, AppButton, AppIcon, Card, Container } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { navigate } from '../../../../navigation/navigationRef';
import { ROUTES } from '../../../../navigation/routes';
import { useBusinessRegistration } from '../hooks/useBusinessRegistration';

export function renderRegistrationSignIn(businessRegistrationState: ReturnType<typeof useBusinessRegistration>) {
    const { onCancel } = businessRegistrationState;
    return (
        <Screen className="flex-1 bg-muted">
          <View className="flex-row items-center px-4 py-3.5 bg-card border-b border-border">
            {onCancel && (
              <TouchableOpacity
                onPress={onCancel}
                accessibilityLabel="Cancel"
                accessibilityRole="button"
                className="mr-3 p-1"
              >
                <AppIcon name="ArrowLeft" size={20} color={base.brand[500]} />
              </TouchableOpacity>
            )}
            <AppText variant="h3" className="font-bold text-foreground">
              Register as Business
            </AppText>
          </View>
          <Container className="flex-1 p-4">
            <Card className="p-6 items-center mt-4">
              <View className="w-16 h-16 rounded-full bg-muted items-center justify-center mb-4">
                <AppIcon name="Building2" size={28} color={base.slate[400]} />
              </View>
              <AppText variant="h3" className="font-bold text-foreground text-center mb-1">
                Sign in to register your business
              </AppText>
              <AppText variant="body" className="text-foreground-subtle text-center mb-5">
                Get a verified business badge, post unlimited ads, and grow your sales on Esparex.
              </AppText>
              <AppButton
                label="Sign In / Register"
                onPress={() => navigate(ROUTES.AUTH_STACK)}
                className="w-full"
                accessibilityLabel="Sign in to register your business"
              />
            </Card>
          </Container>
        </Screen>
    );
}
