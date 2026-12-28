import React from 'react';
import { View, FlatList, ActivityIndicator } from 'react-native';
import { Screen, Container, Card, AppText, AppButton } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { useQuery } from '@tanstack/react-query';
import { services } from '../../../../bootstrap';
import { AccountHeader } from '../../../common/components/AccountHeader';
import { EmptyState } from '../../../common/components/EmptyState';
import { ErrorState } from '../../../common/components/ErrorState';
import { useAuth } from '../../../../providers/AuthProvider';
import { navigate } from '../../../../navigation/navigationRef';
import { ROUTES } from '../../../../navigation/routes';
import { PAYMENT_STATUS } from '@esparex/contracts';
import { PaymentTransaction, paymentState } from '../../domain/PaymentTransaction';
import { formatAppDate } from '@esparex/shared';

interface TransactionHistoryScreenProps {
  onBack?: () => void;
}

export function TransactionHistoryScreen({ onBack }: TransactionHistoryScreenProps = {}) {
  const { status: authStatus } = useAuth();
  const { data: transactions, isLoading, isError, refetch } = useQuery<PaymentTransaction[], Error>({
    queryKey: ['payment', 'history'],
    queryFn: () => services.paymentService.getTransactionHistory(),
    enabled: authStatus === 'authenticated',
    staleTime: 1000 * 60 * 5,
  });

  const renderTransactionItem = ({ item }: { item: PaymentTransaction }) => {
    const status = paymentState(item);
    const isSuccess = status === PAYMENT_STATUS.SUCCESS;
    return (
      <Card className="p-3.5 rounded-xl bg-card border border-border mb-2.5">
        <View className="flex-row justify-between mb-1.5">
          <AppText variant="body" className="flex-1 mr-2 font-bold text-foreground">
            {item.planName || 'Credit Purchase'}
          </AppText>
          <AppText variant="body" className="font-bold text-brand-700">
            ₹{item.amount}
          </AppText>
        </View>
        <View className="flex-row justify-between items-center">
          <AppText variant="caption" className="text-foreground-secondary">
            {formatAppDate(item.createdAt)}
          </AppText>
          <AppText
            variant="caption"
            className={`font-bold ${isSuccess ? 'text-success-dark' : 'text-warning-dark'}`}
          >
            {status}
          </AppText>
        </View>
      </Card>
    );
  };

  return (
    <Screen className="flex-1 bg-background">
      <AccountHeader title="Purchase History" onBack={onBack} />
      <Container className="flex-1 p-4">
        {authStatus === 'anonymous' ? (
          <EmptyState
            icon="FileText"
            title="Sign in to view purchase history"
            description="Access invoices and receipts for your credit purchases."
            action={(
              <AppButton
                label="Sign In / Register"
                onPress={() => navigate(ROUTES.AUTH_STACK)}
                className="mt-5"
                accessibilityLabel="Sign in to view purchase history"
              />
            )}
          />
        ) : authStatus !== 'authenticated' || isLoading ? (
          <ActivityIndicator size="large" color={base.brand[500]} className="mt-8" />
        ) : isError && !transactions?.length ? (
          <ErrorState title="Couldn’t load purchase history" onRetry={() => refetch()} />
        ) : (
          <FlatList
            data={transactions || []}
            keyExtractor={(item) => item.id}
            renderItem={renderTransactionItem}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={true}
            windowSize={5}
            maxToRenderPerBatch={8}
            initialNumToRender={10}
            ListEmptyComponent={
              <EmptyState
                icon="FileText"
                title="No purchases yet"
                description="Your credit purchases will appear here."
              />
            }
          />
        )}
      </Container>
    </Screen>
  );
}

