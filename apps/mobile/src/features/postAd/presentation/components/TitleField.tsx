import React from 'react';
import { View, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFieldFeedback, AppInput, AppText, AppIcon } from '@esparex/mobile-ui';
import { MAX_AD_TITLE_CHARS } from '@esparex/contracts';
import { base } from '@esparex/design-tokens';

interface TitleFieldProps {
  error?: string;
  value: string | undefined;
  onChange: (text: string) => void;
  onAiGenerate?: () => void;
  isGeneratingAi?: boolean;
}

export const TitleField = ({
  error,
  value,
  onChange,
  onAiGenerate,
  isGeneratingAi = false,
}: TitleFieldProps) => {
  const { input } = useFieldFeedback(error);
  const currentLength = value?.length || 0;

  return (
    <View className="mb-4">
      <View className="flex-row items-center justify-between mb-1.5">
        <AppText variant="caption" className="font-semibold text-foreground">
          Title <AppText className="text-destructive-dark">*</AppText>
        </AppText>

        {onAiGenerate && (
          <TouchableOpacity
            onPress={onAiGenerate}
            disabled={isGeneratingAi}
            className="flex-row items-center px-2.5 py-1 rounded-full bg-info/10 border border-info/30"
            accessibilityRole="button"
            accessibilityLabel="Auto-fill title with AI"
          >
            {isGeneratingAi ? (
              <ActivityIndicator size="small" color={base.brand[500]} />
            ) : (
              <>
                <AppIcon name="Sparkles" size={12} color={base.brand[500]} />
                <AppText variant="caption" className="ml-1 text-primary font-semibold">
                  Auto-fill (AI)
                </AppText>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>

      <AppInput
        {...input}
        value={value ?? ''}
        onChangeText={onChange}
        placeholder="e.g. Apple MacBook Pro M2 16-inch 512GB"
        returnKeyType="next"
        autoCapitalize="sentences"
        autoCorrect
        maxLength={MAX_AD_TITLE_CHARS}
        leftIcon={<AppIcon name="Tag" size={16} color={base.slate[400]} />}
        accessibilityLabel="Listing title"
      />

      <View className="flex-row justify-end mt-1">
        <AppText
          variant="caption"
          className={`text-caption ${
            currentLength > MAX_AD_TITLE_CHARS ? 'text-destructive font-bold' : 'text-muted-foreground'
          }`}
        >
          {currentLength} / {MAX_AD_TITLE_CHARS} characters
        </AppText>
      </View>
    </View>
  );
};
