import { View, FlatList, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Screen, Container, Card, AppButton, AppText, AppIcon } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { CreateSmartAlertModal } from '../components/CreateSmartAlertModal';
import type { SmartAlertRecord as SmartAlert } from '@esparex/contracts';
import { type SmartAlertsScreenProps, useAlertList } from '../hooks/useAlertList';
import { renderAlertSignIn } from '../components/RenderAlertSignIn';

export function SmartAlertsScreen(props: SmartAlertsScreenProps) {
    const alertListState = useAlertList(props);
    const {
        onUpgradePlan, onBack, authStatus, alerts, isLoading, deleteMutation, modalVisible,
        setModalVisible, editingAlert, setEditingAlert,
    } = alertListState;

  if (authStatus === 'anonymous') return renderAlertSignIn(alertListState);

  const handleDelete = (alertItem: SmartAlert) => {
    Alert.alert('Delete Smart Alert', `Are you sure you want to delete "${alertItem.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteMutation.mutate(alertItem.id),
      },
    ]);
  };

  const renderAlertItem = ({ item }: { item: SmartAlert }) => (
    <Card className="p-4 rounded-2xl bg-card border border-border mb-3">
      <View className="flex-row justify-between items-center mb-1.5">
        <AppText variant="body-lg" className="flex-1 font-bold text-foreground">
          {item.name}
        </AppText>
        <TouchableOpacity
          className="min-h-11 justify-center px-3"
          accessibilityRole="button"
          accessibilityLabel={`Edit smart alert ${item.name}`}
          onPress={() => { setEditingAlert(item); setModalVisible(true); }}
        >
          <AppText variant="body" className="font-semibold text-primary">Edit</AppText>
        </TouchableOpacity>
        <TouchableOpacity
          className="min-h-11 justify-center px-2"
          onPress={() => handleDelete(item)}
          accessibilityRole="button"
          accessibilityLabel={`Delete smart alert ${item.name}`}
        >
          <AppText variant="caption" className="font-semibold text-destructive-dark">
            Delete
          </AppText>
        </TouchableOpacity>
      </View>

      {item.criteria?.keywords && (
        <AppText variant="caption" className="text-foreground-secondary mb-0.5">
          Keywords: {item.criteria.keywords}
        </AppText>
      )}
      {item.criteria?.category && (
        <AppText variant="caption" className="text-foreground-secondary mb-0.5">
          Category: {item.criteria.category}
        </AppText>
      )}
      {item.criteria?.location && (
        <AppText variant="caption" className="text-foreground-secondary mb-0.5">
          Location: {item.criteria.location}
        </AppText>
      )}

      <View className="mt-2 pt-2 border-t border-border">
        <AppText variant="caption" className="font-semibold text-brand-600 dark:text-brand-400">
          🔔 {item.frequency === 'instant' ? 'Instant Push' : 'Daily Digest'}
        </AppText>
      </View>
    </Card>
  );

  return (
    <Screen className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-4 py-3.5 bg-card border-b border-border">
        <View className="flex-row items-center">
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
            Smart Search Alerts
          </AppText>
        </View>
        <TouchableOpacity
          className="bg-brand-600 dark:bg-brand-500 px-3 py-1.5 rounded-lg"
          onPress={() => {
            setEditingAlert(null);
            setModalVisible(true);
          }}
        >
          <AppText variant="caption" className="font-bold text-white">
            + New Alert
          </AppText>
        </TouchableOpacity>
      </View>

      <Container className="flex-1 p-4">
        {isLoading ? (
          <ActivityIndicator size="large" color={base.brand[500]} className="mt-8" />
        ) : (
          <FlatList
            data={alerts || []}
            keyExtractor={(item) => item.id}
            renderItem={renderAlertItem}
            ListEmptyComponent={
              <Card className="p-6 rounded-2xl bg-card items-center border border-border">
                <AppText variant="h3" className="font-bold text-foreground mb-1.5 text-center">
                  No Active Smart Alerts
                </AppText>
                <AppText variant="body" className="text-foreground-secondary text-center mb-4 leading-5">
                  Create a smart alert to receive instant push notifications when matching spare parts or listings are posted.
                </AppText>
                <AppButton
                  label="Create Smart Alert"
                  onPress={() => {
                    setEditingAlert(null);
                    setModalVisible(true);
                  }}
                  className="bg-brand-600 hover:bg-brand-700"
                />
              </Card>
            }
          />
        )}
      </Container>

      <CreateSmartAlertModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        initialAlert={editingAlert}
        onQuotaExceeded={onUpgradePlan}
      />
    </Screen>
  );
}
