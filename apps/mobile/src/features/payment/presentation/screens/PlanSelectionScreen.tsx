import { View, ScrollView, Alert, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Screen, Container, Card, AppButton, AppText, AppIcon } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { Plan } from '@esparex/contracts';
import { type PlanSelectionScreenProps, usePlanSelection } from '../hooks/usePlanSelection';
import { renderPlanSignIn } from '../components/RenderPlanSignIn';
import { renderPlanSummary } from '../components/RenderPlanSummary';

export function PlanSelectionScreen(props: PlanSelectionScreenProps) {
    const planSelectionState = usePlanSelection(props);
    const {
        onSuccess, onBack, authStatus, plans, loadingPlans, checkoutMutation, selectedPlanId,
        setSelectedPlanId,
    } = planSelectionState;

  if (authStatus === 'anonymous') {
    return (
      renderPlanSignIn(planSelectionState)
    );
  }

  const handlePurchase = (plan: Plan) => {
    setSelectedPlanId(plan.id);

    checkoutMutation.mutate(
      { plan },
      {
        onSuccess: (result) => {
          Alert.alert(
            'Payment Successful',
            `Payment ID: ${result.razorpay_payment_id}\nYour ad credits have been added to your wallet!`,
            [
              {
                text: 'OK',
                onPress: () => onSuccess && onSuccess(),
              },
            ]
          );
        },
        onError: (err: unknown) => {
          const message = err instanceof Error ? err.message : String(err || '');
          if (message.toLowerCase().includes('cancelled')) {
            return; // User cancelled — silent exit
          }
          Alert.alert('Checkout Failed', message || 'Unable to complete payment order. Please try again.');
        },
      }
    );
  };

  return (
    <Screen className="flex-1 bg-background">
      <View className="flex-row items-center px-4 py-3.5 bg-card border-b border-border">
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
          Ad Credits & Wallet Plans
        </AppText>
      </View>

      <ScrollView className="flex-1">
        {/* Wallet Credit Badge Summary */}
        {renderPlanSummary(planSelectionState)}

        {/* Plan Cards List */}
        <Container className="px-4 pb-6">
          <AppText variant="h4" className="font-bold text-foreground mb-3">
            Available Credit Packages
          </AppText>

          {loadingPlans && (
            <View className="p-8 items-center">
              <ActivityIndicator size="large" color={base.brand[500]} />
            </View>
          )}

          {plans && plans.length === 0 && (
            <Card className="p-5 rounded-xl bg-card items-center border-border">
              <AppText variant="body" className="text-foreground-secondary">
                No active credit packages available right now.
              </AppText>
            </Card>
          )}

          {plans?.map((plan) => {
            const isProcessing = checkoutMutation.isPending && selectedPlanId === plan.id;
            return (
              <Card key={plan.id} className="p-4 rounded-2xl bg-card border-border mb-3">
                <View className="flex-row justify-between items-center mb-1.5">
                  <AppText variant="h4" className="font-bold text-foreground">
                    {plan.name}
                  </AppText>
                  <AppText variant="h3" className="font-extrabold text-brand-600 dark:text-brand-400">
                    {plan.currency === 'INR' || !plan.currency ? '₹' : plan.currency}
                    {plan.price}
                  </AppText>
                </View>

                {plan.description && (
                  <AppText variant="caption" className="text-foreground-secondary mb-2.5">
                    {plan.description}
                  </AppText>
                )}

                <View className="mb-3.5">
                  <AppText variant="caption" className="text-foreground-secondary mb-1">
                    ✓ {plan.credits} Listing Credits included
                  </AppText>
                  {plan.durationDays && (
                    <AppText variant="caption" className="text-foreground-secondary mb-1">
                      ✓ Valid for {plan.durationDays} days
                    </AppText>
                  )}
                </View>

                <AppButton
                  label={isProcessing ? 'Processing...' : 'Buy Package'}
                  onPress={() => handlePurchase(plan)}
                  disabled={isProcessing}
                  variant="primary"
                />
              </Card>
            );
          })}
        </Container>
      </ScrollView>
    </Screen>
  );
}
