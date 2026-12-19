"use client";
import * as React from "react";
import { buttonVariants } from "@esparex/ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { ChevronDown, SortAsc } from "@esparex/ui";
import { PUBLIC_BROWSE_SORT_LABELS, type SortOption } from "@/lib/publicBrowseSort";

const SORT_LABELS = PUBLIC_BROWSE_SORT_LABELS;

const SORT_OPTIONS = Object.keys(SORT_LABELS) as SortOption[];

type SortDropdownTriggerProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
    open: boolean;
    sort: SortOption;
};

const SortDropdownTrigger = React.forwardRef<HTMLButtonElement, SortDropdownTriggerProps>(function SortDropdownTrigger({
    className,
    open,
    sort,
    type = "button",
    ...props
}, ref) {
    return (
        <button
            ref={ref}
            type={type}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={`Sort listings, current ${SORT_LABELS[sort]}`}
            className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-11 min-w-0 gap-1.5 rounded-full border-border bg-card px-3 shadow-none hover:bg-muted cursor-pointer",
                className
            )}
            {...props}
        >
            <SortAsc className="hidden sm:block size-4 text-foreground-subtle" />
            <span className="truncate font-medium text-foreground text-small">{SORT_LABELS[sort]}</span>
            <ChevronDown className={cn("size-[theme(spacing[3.5])] text-foreground-subtle transition-transform", open && "rotate-180")} />
        </button>
    );
});

type SortDropdownMenuProps = {
    sort: SortOption;
    onSelect: (value: SortOption) => void;
};

function SortDropdownMenu({
    sort,
    onSelect,
}: SortDropdownMenuProps) {
    return (
        <DropdownMenuContent
            align="end"
            sideOffset={8}
            className="w-52 rounded-xl border border-border p-1 shadow-xl bg-card"
        >
            {SORT_OPTIONS.map((key) => (
                <DropdownMenuItem
                    key={key}
                    onSelect={() => onSelect(key)}
                    aria-selected={sort === key}
                    className={cn(
                        "min-h-11 cursor-pointer rounded-lg px-3 py-2.5 text-body",
                        sort === key
                            ? "bg-primary text-primary-foreground font-medium focus:bg-primary focus:text-primary-foreground"
                            : "text-foreground focus:bg-muted focus:text-primary"
                    )}
                >
                    {SORT_LABELS[key]}
                </DropdownMenuItem>
            ))}
        </DropdownMenuContent>
    );
}

type SortDropdownProps = {
    open: boolean;
    onOpenChange: (nextOpen: boolean) => void;
    sort: SortOption;
    onSelect: (value: SortOption) => void;
};

export function SortDropdown({
    open,
    onOpenChange,
    sort,
    onSelect,
}: SortDropdownProps) {
    return (
        <DropdownMenu open={open} onOpenChange={onOpenChange}>
            <DropdownMenuTrigger asChild>
                <SortDropdownTrigger
                    open={open}
                    sort={sort}
                />
            </DropdownMenuTrigger>
            <SortDropdownMenu
                sort={sort}
                onSelect={(value) => {
                    onSelect(value);
                    onOpenChange(false);
                }}
            />
        </DropdownMenu>
    );
}
