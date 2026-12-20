"use client";
import Link from "next/link";
import { MoreHorizontal, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@esparex/ui";
import { useBusinessShortcuts } from './useBusinessShortcuts';

export function BusinessPostFAB() {
    const shortcuts = useBusinessShortcuts();
    if (!shortcuts) return null;
    const { isOpen, setIsOpen, actions } = shortcuts;

    return (
        <div className="w-1/5 md:w-auto md:shrink-0">
            <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
                <DropdownMenuTrigger
                    aria-label="More actions"
                    className="flex h-12 w-full flex-col gap-1 items-center justify-center rounded-xl text-foreground-secondary md:h-11 md:w-11 md:rounded-full hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                    <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
                    <span className="text-tiny font-medium leading-none md:hidden">More</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" align="end" sideOffset={12} aria-label="Listing shortcuts" className="w-56 rounded-xl p-1.5">
                    {actions.map(action => {
                        const Icon = action.icon;
                        const content = <><Icon className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{action.label}</span></>;
                        const itemClass = "min-h-11 gap-3 rounded-lg px-3 text-body cursor-pointer";
                        if ("onClick" in action && action.onClick) {
                            return <DropdownMenuItem key={action.id} onSelect={action.onClick} className={itemClass}>{content}</DropdownMenuItem>;
                        }
                        if (!("href" in action) || !action.href) return null;
                        return (
                            <DropdownMenuItem key={action.id} asChild className={itemClass}>
                                <Link href={action.href}>{content}</Link>
                            </DropdownMenuItem>
                        );
                    })}
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
