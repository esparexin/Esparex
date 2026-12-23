const nativeFaces = {
  normal: 'PlusJakartaSans-Regular',
  medium: 'PlusJakartaSans-Medium',
  semibold: 'PlusJakartaSans-SemiBold',
  bold: 'PlusJakartaSans-Bold',
};

export const typography = {
  fonts: {
    sans: ['var(--font-primary)', 'Noto Sans Telugu', 'Kohinoor Telugu', 'Noto Sans Devanagari', 'Kohinoor Devanagari', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
    mono: ['var(--font-mono, ui-monospace)', 'monospace'],
  },
  mobileFonts: {
    sans: nativeFaces.normal,
    mono: 'monospace',
  },
  nativeFaces,
  offlineStyle: { fontFamily: 'system-ui, -apple-system, sans-serif' },
  lineHeight: { none: 1, tight: 1.2, snug: 1.3, normal: 1.5, relaxed: 1.55, loose: 2 },
  letterSpacing: { tight: -0.02, normal: 0, wide: 0.02 },
  fontSizes: {
    'display': ['2.25rem', { lineHeight: '1.2', letterSpacing: '-0.02em' }], // 36px
    'h1': ['1.875rem', { lineHeight: '1.25', letterSpacing: '-0.02em' }],  // 30px
    'h2': ['1.5rem', { lineHeight: '1.3', letterSpacing: '-0.01em' }],     // 24px
    'h3': ['1.25rem', { lineHeight: '1.35', letterSpacing: '-0.01em' }],    // 20px
    'h4': ['1.125rem', { lineHeight: '1.4', letterSpacing: '0' }],          // 18px
    'body-lg': ['1rem', { lineHeight: '1.5', letterSpacing: '0' }],         // 16px
    'body': ['0.875rem', { lineHeight: '1.55', letterSpacing: '0' }],       // 14px
    'small': ['0.8125rem', { lineHeight: '1.5', letterSpacing: '0' }],      // 13px
    'caption': ['0.75rem', { lineHeight: '1.4', letterSpacing: '0' }],      // 12px
    'tiny': ['0.6875rem', { lineHeight: '1.4', letterSpacing: '0' }],       // 11px
  } satisfies Record<string, [string, { lineHeight: string; letterSpacing: string }]>,
  fontWeights: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  } as const,
};

export type TypographyFontSize = keyof typeof typography.fontSizes;
export type TypographyFontWeight = keyof typeof typography.fontWeights;

// NativeWind uses a different rem base for layout. Convert only text dimensions.
function remToPx(value: string) {
  return Number.parseFloat(value) * 16;
}

export function fontSizePx(size: TypographyFontSize) {
  return remToPx(typography.fontSizes[size][0]);
}

export const nativeFontSizes = Object.fromEntries(
  Object.entries(typography.fontSizes).map(([key, [rem, metrics]]) => {
    const size = remToPx(rem);
    return [key, [`${size}px`, {
      lineHeight: `${Math.ceil(size * Number(metrics.lineHeight))}px`,
      letterSpacing: `${size * Number.parseFloat(metrics.letterSpacing)}px`,
    }]];
  })
);

const scale = typography.fontSizes;
export const webTypography = {
  fontFamily: typography.fonts,
  fontWeight: typography.fontWeights,
  lineHeight: {
    compact: scale.h4[1].lineHeight, copy: '1.45',
    banner: scale.h3[1].lineHeight, icon: scale.display[1].lineHeight,
  },
  fontSize: {
    ...scale,
    xs: scale.caption, sm: scale.small, base: scale.body, lg: scale.h4, xl: scale.h3,
    '2xl': scale.h2, '3xl': scale.h1, '4xl': scale.display,
  },
  letterSpacing: { wider: '0.05em', toolbar: '0.12em', navigation: '0.14em', otp: '0.25em' },
};
