import { DefaultTheme, Theme } from '@react-navigation/native';
import { mobileSemanticColors, typography } from '@esparex/design-tokens';

export const appNavigationTheme: Theme = {
  ...DefaultTheme,
  dark: false,
  fonts: {
    regular: { fontFamily: typography.nativeFaces.normal, fontWeight: 'normal' },
    medium: { fontFamily: typography.nativeFaces.medium, fontWeight: 'normal' },
    bold: { fontFamily: typography.nativeFaces.bold, fontWeight: 'normal' },
    heavy: { fontFamily: typography.nativeFaces.bold, fontWeight: 'normal' },
  },
  colors: {
    ...DefaultTheme.colors,
    primary: mobileSemanticColors.light.primary,
    background: mobileSemanticColors.light.background,
    card: mobileSemanticColors.light.card,
    text: mobileSemanticColors.light.foreground,
    border: mobileSemanticColors.light.border,
    notification: mobileSemanticColors.light.destructive,
  },
};
