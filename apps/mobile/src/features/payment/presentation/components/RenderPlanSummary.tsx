import { View } from 'react-native';
import { Container, Card, AppText } from '@esparex/mobile-ui';
import { usePlanSelection } from '../hooks/usePlanSelection';

export function renderPlanSummary(planSelectionState: ReturnType<typeof usePlanSelection>) {
    const { wallet } = planSelectionState;
    return (
        <Container className="p-4">
          <Card className="p-4 rounded-2xl bg-foreground border-none">
            <AppText variant="caption" className="font-semibold text-background mb-3">
              Your Credit Balances
            </AppText>
            <View className="flex-row justify-between">
              <View className="items-center flex-1">
                <AppText variant="h2" className="font-extrabold text-background">
                  {wallet?.adCredits ?? 0}
                </AppText>
                <AppText variant="caption" className="text-background mt-0.5">
                  Ad Credits
                </AppText>
              </View>
              <View className="items-center flex-1">
                <AppText variant="h2" className="font-extrabold text-background">
                  {wallet?.spotlightCredits ?? 0}
                </AppText>
                <AppText variant="caption" className="text-background mt-0.5">
                  Spotlight
                </AppText>
              </View>
              <View className="items-center flex-1">
                <AppText variant="h2" className="font-extrabold text-background">
                  {wallet?.smartAlertSlots ?? 0}
                </AppText>
                <AppText variant="caption" className="text-background mt-0.5">
                  Alert Slots
                </AppText>
              </View>
            </View>
          </Card>
        </Container>
    );
}
