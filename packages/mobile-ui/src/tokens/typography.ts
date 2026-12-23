import { typography as canonicalTypography } from '@esparex/design-tokens';

/**
 * typography.ts — Mobile UI Typography Tokens for Esparex Platform
 * Re-exports canonical typography tokens derived from @esparex/design-tokens SSOT.
 */

export const typography = {
  fontFamily: canonicalTypography.mobileFonts,
  fontSize: canonicalTypography.fontSizes,
  fontWeight: canonicalTypography.fontWeights,
  lineHeight: canonicalTypography.lineHeight,
  letterSpacing: canonicalTypography.letterSpacing,
};

export type { TypographyFontSize, TypographyFontWeight } from '@esparex/design-tokens';
