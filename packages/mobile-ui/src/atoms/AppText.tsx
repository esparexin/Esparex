import type { TypographyFontSize, TypographyFontWeight } from '@esparex/design-tokens';
import React from 'react';
import { Text as RNText, TextProps as RNTextProps } from 'react-native';

export interface AppTextProps extends RNTextProps {
  variant?: TypographyFontSize | 'label';
  color?: 'default' | 'secondary' | 'muted' | 'brand' | 'error' | 'success';
  weight?: TypographyFontWeight;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

const normalizeTextChildren = (children: React.ReactNode): React.ReactNode => {
  if (Array.isArray(children)) {
    if (children.every((child) => typeof child === 'string' || typeof child === 'number' || child === null || child === undefined)) {
      return children.filter((c) => c !== null && c !== undefined).join('');
    }
  }
  return children;
};

export const AppText: React.FC<AppTextProps> = ({
  variant = 'body',
  color = 'default',
  weight,
  align = 'left',
  className = '',
  style,
  children,
  ...props
}) => {
  const sizes = {
    display: 'text-display', h1: 'text-h1', h2: 'text-h2', h3: 'text-h3', h4: 'text-h4',
    'body-lg': 'text-body-lg', body: 'text-body', small: 'text-small',
    label: 'text-body', caption: 'text-caption', tiny: 'text-tiny',
  };
  const weights = {
    normal: 'font-normal', medium: 'font-medium', semibold: 'font-semibold', bold: 'font-bold',
  };
  const defaults: Partial<Record<typeof variant, TypographyFontWeight>> = {
    display: 'bold', h1: 'bold', h2: 'bold', h3: 'semibold', h4: 'semibold', label: 'medium',
  };
  // A class supplied by the caller must not compete with a default font face.
  const face = /\bfont-(normal|medium|semibold|bold|mono|sans)\b/.test(className)
    ? ''
    : weights[weight ?? defaults[variant] ?? 'normal'];

  const getColorStyles = () => {
    switch (color) {
      case 'secondary': return 'text-foreground-secondary';
      case 'muted': return 'text-muted-foreground';
      case 'brand': return 'text-brand-600';
      case 'error': return 'text-destructive';
      case 'success': return 'text-success';
      case 'default': return 'text-foreground';
      // RC-5 FIX: Use semantic text-foreground instead of the primitive
      // palette classes whose dark: variants were inert without darkMode (RC-1).
      // text-foreground resolves to a concrete hex via the fixed NativeWind config.
      default: return 'text-foreground';
    }
  };

  const getAlignStyles = () => {
    switch (align) {
      case 'center': return 'text-center';
      case 'right': return 'text-right';
      case 'left':
      default: return 'text-left';
    }
  };

  const classes = [
    sizes[variant],
    getColorStyles(),
    face,
    getAlignStyles(),
    className
  ].filter(Boolean).join(' ');

  return (
    <RNText className={classes} style={style} {...props}>
      {normalizeTextChildren(children)}
    </RNText>
  );
};
