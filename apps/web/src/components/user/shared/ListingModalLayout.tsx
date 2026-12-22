import React from "react";
import { X } from "@esparex/ui";
import { cn } from "@/lib/utils";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Spinner,
  zIndexStyle,
} from "@esparex/ui";

interface ListingModalLayoutProps {
    title: string;
    subtitle?: string;
    onClose: () => void;
    fullScreen?: boolean;
    className?: string;
    children: React.ReactNode;
}

export function ListingModalLayout({ title, subtitle, onClose, fullScreen, className, children }: ListingModalLayoutProps) {
    if (fullScreen) {
        return (
            <Dialog open={true} onOpenChange={(open) => { if (!open) onClose(); }}>
                <DialogContent
                    hideClose
                    data-keyboard-anchor="top"
                    className="fixed inset-0 top-0 left-0 translate-x-0 translate-y-0 w-full max-w-none h-[var(--visual-viewport-height,100dvh)] max-h-none rounded-none border-none p-0 bg-background text-foreground flex flex-col overflow-hidden"
                    style={zIndexStyle("listingModal")}
                >
                    <header className="shrink-0 bg-background border-b border-border flex items-center px-4 h-14 sm:px-6">
                        <div className="flex items-center w-full max-w-2xl mx-auto">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={onClose}
                                aria-label="Close modal"
                                className="h-9 w-9 -ml-1 rounded-full text-foreground-subtle hover:bg-muted hover:text-foreground shrink-0 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </Button>
                            <div className="flex-1 flex items-center gap-2.5 ml-2">
                                <DialogTitle className="font-semibold text-foreground text-body-lg sm:text-h4 tracking-tight">
                                    {title}
                                </DialogTitle>
                                {subtitle && (
                                    <span aria-current="step" className="text-tiny sm:text-caption font-bold text-primary-foreground bg-primary px-2.5 py-0.5 rounded-full uppercase tracking-wide">
                                        {subtitle}
                                    </span>
                                )}
                            </div>
                        </div>
                    </header>
                    <div className="flex-1 flex flex-col w-full mx-auto max-w-2xl overflow-hidden">
                        {children}
                    </div>
                </DialogContent>
            </Dialog>
        );
    }

    return (
        <Dialog open={true} onOpenChange={(open) => { if (!open) onClose(); }}>
            <DialogContent
                hideClose
                variant="bottomSheet" aria-modal="true" data-keyboard-anchor="responsive"
                // F-V3: height uses the visual-viewport var (keyboard-aware).
                // Was fixed h-[88dvh]: on iOS keyboard-open the dialog kept
                // layout-viewport height and pushed its header off-screen.
                className={cn("h-[var(--visual-viewport-height,100dvh)] max-h-none rounded-none max-sm:!animate-none sm:h-[82dvh] sm:max-h-[760px] sm:min-h-[580px]", className)}
                style={zIndexStyle("listingModal")}
            >
                <header className="shrink-0 bg-card border-b border-border flex items-center gap-3 px-4 py-1 sm:px-5 sm:py-3.5">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="h-11 w-11 rounded-full text-foreground-secondary hover:bg-muted hover:text-foreground shrink-0 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </Button>
                    <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2.5 min-w-0">
                        <DialogTitle className="font-semibold text-foreground text-body-lg sm:text-h4 tracking-tight truncate">
                            {title}
                        </DialogTitle>
                        {subtitle && (
                            <span aria-current="step" className="self-start sm:self-auto text-tiny sm:text-caption font-semibold text-primary-foreground bg-primary px-2 py-0.5 sm:px-2.5 rounded-full uppercase tracking-wide truncate max-w-full">
                                {subtitle}
                            </span>
                        )}
                    </div>
                </header>
                <div className="flex-1 flex flex-col overflow-hidden min-h-0">
                    {children}
                </div>
            </DialogContent>
        </Dialog>
    );
}

export function ListingModalBody({
    children,
    className,
    ...props
}: React.HTMLAttributes<HTMLDivElement> & { children: React.ReactNode }) {
    return (
        <div
            {...props}
            className={cn("flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-4 py-4 sm:px-6 sm:py-5 space-y-4", className)}
        >
            {children}
        </div>
    );
}

export function ListingModalFooter({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <footer className={cn("shrink-0 bg-card border-t border-border px-4 py-3 pb-[max(14px,env(safe-area-inset-bottom))] sm:px-6 sm:py-4 sticky bottom-0 z-20 shadow-lg shadow-black/5", className)}>
            {children}
        </footer>
    );
}

export function ListingModalLoading({ onClose }: { onClose?: () => void }) {
    return (
        <Dialog open onOpenChange={open => { if (!open) onClose?.(); }}>
            <DialogContent
                hideClose={!onClose}
                className="fixed inset-0 top-0 left-0 translate-x-0 translate-y-0 w-full max-w-none h-full max-h-none border-none p-0 bg-card flex flex-col overflow-hidden sm:fixed sm:left-[50%] sm:top-[50%] sm:translate-x-[-50%] sm:translate-y-[-50%] sm:w-full sm:max-w-md md:max-w-[540px] sm:h-auto sm:max-h-[min(85dvh,calc(var(--visual-viewport-height,100dvh)-3rem))] sm:rounded-2xl sm:shadow-2xl sm:border sm:border-border"
                style={zIndexStyle("listingModal")}
            >
                <DialogTitle className="sr-only">Loading modal</DialogTitle>
                <div className="flex-1 flex items-center justify-center text-muted-foreground text-body gap-2 min-h-[200px]">
                    <Spinner size="md" />
                </div>
            </DialogContent>
        </Dialog>
    );
}