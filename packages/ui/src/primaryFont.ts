import localFont from 'next/font/local';

// Start the one shared face early so Chromium can use tabular figures on first paint.
// Optional display still keeps the first readable face if the connection is slow.
export const primaryFont = localFont({
  src: '../../design-tokens/fonts/PlusJakartaSans.woff2',
  variable: '--font-primary',
  weight: '400 700',
  display: 'optional',
  preload: true,
});
