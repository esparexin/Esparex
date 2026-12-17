"use client";
import Link from "next/link";
import { Plus } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { useBusinessShortcuts } from './useBusinessShortcuts';

/**
 * BusinessPostFAB
 * Floating action button (bottom-right) for authenticated users.
 * Expands to reveal "Create Smart Alert" for all users, and
 * "Post Service" / "Post Spare Part" for verified approved business users.
 * Mounted globally in CommonLayout so it persists across all pages.
 */
export function BusinessPostFAB() {
    const businessShortcutsState = useBusinessShortcuts();
    if (!businessShortcutsState) return null;
    const { isOpen, setIsOpen, actions, mobileBottomOffset } = businessShortcutsState;

    return (
        <div
            className={cn(
                "fixed right-4 md:bottom-8 md:right-6 z-40 flex flex-col items-end gap-3",
                mobileBottomOffset
            )}
            aria-label="Action menu"
        >
            {/* Sub-actions — stagger in from bottom */}
            {actions.map((action, i) => {
                const Icon = action.icon;
                const actionContent = (
                    <>
                        <Icon className="w-4 h-4 shrink-0" />
                        {action.label}
                    </>
                );
                const actionClass = cn(
                    "flex items-center gap-3 pl-4 pr-5 h-11 rounded-full shadow-lg text-white text-body font-semibold transition-all duration-200 cursor-pointer",
                    action.bg,
                    isOpen
                        ? "opacity-100 translate-y-0 pointer-events-auto"
                        : "opacity-0 translate-y-4 pointer-events-none"
                );
                if ("onClick" in action && action.onClick) {
                    return (
                        <button
                            key={action.id}
                            type="button"
                            onClick={() => {
                                setIsOpen(false);
                                action.onClick();
                            }}
                            className={actionClass}
                            style={{ transitionDelay: isOpen ? `${i * 60}ms` : "0ms" }} /* design-token-ignore: dynamic stagger animation */
                            tabIndex={isOpen ? 0 : -1}
                            aria-hidden={!isOpen}
                        >
                            {actionContent}
                        </button>
                    );
                }
                return (
                    <Link
                        key={action.id}
                        href={("href" in action ? action.href : undefined) || "#"}
                        onClick={() => setIsOpen(false)}
                        className={actionClass}
                        style={{ transitionDelay: isOpen ? `${i * 60}ms` : "0ms" }} /* design-token-ignore: dynamic stagger animation */
                        tabIndex={isOpen ? 0 : -1}
                        aria-hidden={!isOpen}
                    >
                        {actionContent}
                    </Link>
                );
            })}

            {/* Trigger button */}
            <button
                onClick={() => setIsOpen(o => !o)}
                aria-label={isOpen ? "Close action menu" : "Open action menu"}
                aria-expanded={isOpen}
                className={cn(
                    "w-14 h-14 rounded-full shadow-xl flex items-center justify-center transition-all duration-200 active:scale-95",
                    isOpen
                        ? "bg-foreground hover:bg-foreground/80"
                        : "bg-primary hover:scale-105"
                )}
            >
                <Plus
                    className={cn(
                        "w-7 h-7 text-white transition-transform duration-300",
                        isOpen && "rotate-45"
                    )}
                />
            </button>
        </div>
    );
}
