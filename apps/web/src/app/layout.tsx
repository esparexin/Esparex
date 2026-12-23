import { ReactNode } from 'react';
import { Geist } from 'next/font/google';
import Script from 'next/script';
import '../styles/globals.css';
import { GoogleTagManager, GoogleTagManagerNoscript } from '@/components/analytics/GoogleTagManager';
import { RootClientShell } from '@/components/providers/RootClientShell';

export { viewport, metadata } from './rootMetadata';
const geist = Geist({
  subsets: ['latin'],
  // Let render-blocking CSS arrive before the browser requests the font it needs.
  preload: false,
  variable: '--font-primary',
  // Keep the first readable face for this view if Geist arrives late.
  display: 'optional',
});

export default function RootLayout({ children }: { children: ReactNode }) {
    const adSenseClientId = process.env.NEXT_PUBLIC_GOOGLE_ADSENSE_CLIENT_ID?.trim();

    return (
        <html lang="en" className={geist.variable} suppressHydrationWarning>
            <head>
                <GoogleTagManager />
            </head>
            <body className="font-sans antialiased">
                <GoogleTagManagerNoscript />
                <RootClientShell>{children}</RootClientShell>
                {adSenseClientId && (
                    <Script
                        async
                        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adSenseClientId}`}
                        strategy="afterInteractive"
                        crossOrigin="anonymous"
                    />
                )}
            </body>
        </html>
    );
}
