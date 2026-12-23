import localFont from 'next/font/local';

// Keep the first readable face when the font arrives late on a slow connection.
export const primaryFont = localFont({
  src: '../../design-tokens/fonts/PlusJakartaSans.woff2',
  variable: '--font-primary',
  weight: '400 700',
  display: 'optional',
  preload: false,
});
