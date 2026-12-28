import { TouchableOpacity, View } from 'react-native';
import { AppIcon, AppText } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';

interface AccountHeaderProps {
  title: string;
  onBack?: () => void;
}

export function AccountHeader({ title, onBack }: AccountHeaderProps) {
  return (
    <View className="flex-row items-center px-4 py-2 bg-card border-b border-border">
      {onBack && (
        <TouchableOpacity
          onPress={onBack}
          accessibilityLabel="Back to profile"
          accessibilityRole="button"
          className="-ml-2 mr-2 min-w-[44px] min-h-[44px] items-center justify-center"
        >
          <AppIcon name="ArrowLeft" size={22} color={base.brand[700]} />
        </TouchableOpacity>
      )}
      <AppText accessibilityRole="header" variant="h3" weight="bold" className="flex-1">
        {title}
      </AppText>
    </View>
  );
}
