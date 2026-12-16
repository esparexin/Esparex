'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RefreshCcw } from '@esparex/ui';

import logger from "@/lib/logger";
import '@/styles/globals.css';

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        // Log the error to an error reporting service
        logger.error('Global Error:', error);
    }, [error]);

    return (
        <html lang="en" suppressHydrationWarning>
            <body>
                <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-8">
                    <div className="w-full max-w-md transition-all">
                        <div className="rounded-3xl border border-border bg-card p-6 text-center shadow-xl sm:p-8">
                            {/* Icon */}
                            <div className="mb-5 flex justify-center">
                                <div className="relative">
                                    <div className="absolute inset-0 rounded-2xl bg-destructive/20 blur-lg opacity-60" />
                                    <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 text-foreground shadow-sm">
                                        <AlertTriangle className="h-8 w-8" strokeWidth={2} />
                                    </div>
                                </div>
                            </div>

                            {/* Title & Message */}
                            <div className="space-y-2">
                                <div className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-3 py-1 text-tiny font-bold uppercase tracking-wider text-foreground">
                                    500 · System Error
                                </div>
                                <h1 className="text-h3 sm:text-h2 font-bold text-foreground">
                                    Critical System Error
                                </h1>
                                <p className="mx-auto max-w-xs text-body text-foreground-secondary leading-relaxed">
                                    An unexpected system error occurred. Please refresh or try returning to homepage.
                                </p>
                            </div>

                            {/* Buttons */}
                            <div className="mt-6 flex flex-row items-center justify-center gap-2.5">
                                <button
                                    type="button"
                                    onClick={reset}
                                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-body font-bold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-95"
                                >
                                    <RefreshCcw className="h-4 w-4" />
                                    <span>Try Again</span>
                                </button>
                                <Link
                                    href="/"
                                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-body font-bold text-foreground-secondary shadow-sm transition-all hover:bg-muted active:scale-95"
                                >
                                    <Home className="h-4 w-4 text-foreground-subtle" />
                                    <span>Homepage</span>
                                </Link>
                            </div>

                            {error.digest ? (
                                <p className="mt-5 text-tiny text-foreground-subtle">
                                    Error ID: {error.digest}
                                </p>
                            ) : null}
                        </div>
                    </div>
                </div>
            </body>
        </html>
    );
}
