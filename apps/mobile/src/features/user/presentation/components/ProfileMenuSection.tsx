import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { AppText, AppIcon } from '@esparex/mobile-ui';
import type { IconName } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';

export interface MenuItem {
  id: string;
  label: string;
  subtitle?: string;
  icon: IconName;
  onPress: () => void;
}

interface ProfileMenuSectionProps {
  title: string;
  items: MenuItem[];
}

export const ProfileMenuSection = ({ title, items }: ProfileMenuSectionProps) => {
  return (
    <View className="mb-4">
      <AppText accessibilityRole="header" variant="caption" className="font-bold text-foreground-secondary uppercase tracking-wider px-1 mb-2">
        {title}
      </AppText>
      <View>
        {items.map((item) => (
          <TouchableOpacity
            key={item.id}
            onPress={item.onPress}
            className="flex-row items-center justify-between min-h-[44px] px-1 py-3 border-b border-border"
            accessibilityRole="button"
            accessibilityLabel={item.label}
            accessibilityHint={item.subtitle}
          >
            <View className="flex-row items-center flex-1 mr-3">
              <View className="mr-3">
                <AppIcon name={item.icon} size={20} color={base.brand[600]} />
              </View>
              <View className="flex-1">
                <AppText variant="body-lg" className="font-semibold tracking-tight text-foreground">
                  {item.label}
                </AppText>
                {item.subtitle && (
                  <AppText variant="caption" className="text-foreground-secondary mt-0.5">
                    {item.subtitle}
                  </AppText>
                )}
              </View>
            </View>
            <AppIcon name="ChevronRight" size={16} color={base.slate[400]} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};
