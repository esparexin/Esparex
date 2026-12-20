"use client";

import type { ReactNode } from "react";
import { Button, Share2, ShieldCheck } from "@esparex/ui";
import { notify } from "@/lib/feedback";
import Link from "next/link";

type SellerIdentityPanelProps = {
    name: string;
    profile?: { share: ShareData; label: string; verification?: string };
    avatar: ReactNode;
    badge?: ReactNode;
    subtitle?: ReactNode;
    meta?: ReactNode;
    trailing?: ReactNode;
    className?: string;
    href?: string | null;
    onClick?: () => void;
};

const BASE_CLASS =
    "flex items-start gap-3 w-full text-left rounded-lg p-2 transition-colors";

export function SellerIdentityPanel({
    name,
    profile,
    avatar,
    badge,
    subtitle,
    meta,
    trailing,
    className,
    href,
    onClick,
}: SellerIdentityPanelProps) {
    if (profile) {
        const share = async () => {
            const data = { ...profile.share, url: profile.share.url || window.location.href };
            try {
                if (navigator.share) return await navigator.share(data);
                await navigator.clipboard.writeText(data.url);
                notify.success("Link copied to clipboard!");
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") return;
                notify.error("Could not share. Copy the link from your address bar.");
            }
        };

        return (
            <div className="flex items-start gap-3">
                <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-h3 font-bold text-primary sm:size-16">
                    {avatar}
                </div>
                <div className="min-w-0 flex-1 break-words">
                    <div className="flex items-center gap-1.5">
                        <h1 className="min-w-0 text-h3 font-bold leading-snug tracking-tight text-foreground">{name}</h1>
                        {profile.verification && (
                            <span role="img" aria-label={profile.verification} title={profile.verification} className="shrink-0 text-primary">
                                <ShieldCheck aria-hidden="true" className="size-4" />
                            </span>
                        )}
                    </div>
                    <div className="mt-0.5 space-y-0.5 text-small text-foreground-secondary">
                        {subtitle}
                        {meta}
                    </div>
                </div>
                <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 rounded-full bg-muted"
                    aria-label={profile.label} onClick={share}>
                    <Share2 aria-hidden="true" className="size-4" />
                </Button>
            </div>
        );
    }

    const content = (
        <>
            {avatar}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                    <h3 className="text-body font-bold text-foreground truncate">{name}</h3>
                    {badge}
                </div>
                {subtitle}
                {meta}
            </div>
            {trailing}
        </>
    );

    if (href) {
        return (
            <Link href={href} className={`${BASE_CLASS} ${className || ""}`}>
                {content}
            </Link>
        );
    }

    if (onClick) {
        return (
            <button type="button" onClick={onClick} className={`${BASE_CLASS} ${className || ""}`}>
                {content}
            </button>
        );
    }

    return <div className={`${BASE_CLASS} ${className || ""}`}>{content}</div>;
}
