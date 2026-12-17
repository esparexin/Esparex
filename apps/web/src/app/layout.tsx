import { ReactNode } from 'react';
import { Geist } from 'next/font/google';
import Script from 'next/script';
import '../styles/globals.css';
import { RootClientShell } from '@/components/providers/RootClientShell';

export { viewport, metadata } from './rootMetadata';
const geist = Geist({
  subsets: ['latin'],
  variable: '--font-primary',
  display: 'swap',
});

export default function RootLayout({ children }: { children: ReactNode }) {
    const adSenseClientId = process.env.NEXT_PUBLIC_GOOGLE_ADSENSE_CLIENT_ID?.trim();

    return (
        <html lang="en" className={geist.variable} suppressHydrationWarning>
            <body className="font-sans antialiased">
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
