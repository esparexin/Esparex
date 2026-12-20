import { View, ScrollView, Alert, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Screen, Container, Card, AppButton, AppText, AppIcon } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { useEffect } from 'react';
import { PAYMENT_STATUS } from '@esparex/contracts';
import { type PlanSelectionScreenProps, usePlanSelection } from '../hooks/usePlanSelection';
import { renderPlanSignIn } from '../components/RenderPlanSignIn';
import { renderPlanSummary } from '../components/RenderPlanSummary';

export function PlanSelectionScreen(props: PlanSelectionScreenProps) {
  const planSelectionState = usePlanSelection(props);
  const { onSuccess, onBack, authStatus, plans, loadingPlans, checkoutMutation, profile } = planSelectionState;
  const { data, isPending, pending, check, disabled, variables } = checkoutMutation;

  useEffect(() => {
    if (data === PAYMENT_STATUS.SUCCESS) {
      Alert.alert('Purchase confirmed', 'Your plan has been applied.', [{ text: 'OK', onPress: onSuccess }]);
    } else if (data === PAYMENT_STATUS.FAILED || data === PAYMENT_STATUS.CANCELLED || data === PAYMENT_STATUS.REFUNDED) {
      Alert.alert('Purchase status', data);
    }
  }, [data, onSuccess]);

  if (authStatus === 'anonymous') return renderPlanSignIn(planSelectionState);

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

          {profile.isError && <AppButton label="Retry account check" onPress={() => profile.refetch()} />}
          {(pending || isPending) && (
            <View className="mb-3">
              <AppText accessibilityLiveRegion="polite" variant="body">
                {isPending ? 'Checking purchase…' : 'Awaiting confirmation. Check the existing purchase before buying again.'}
              </AppText>
              {pending && <AppButton label="Check purchase" onPress={() => check()} disabled={isPending} />}
            </View>
          )}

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
            const isProcessing = isPending && variables?.plan?.id === plan.id;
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
                  onPress={() => check(plan)}
                  disabled={disabled}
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
