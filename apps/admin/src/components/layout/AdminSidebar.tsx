"use client";
import { Menu, PanelLeftClose, PanelLeftOpen, X } from "@esparex/ui";
import { SidebarNavigation } from "./SidebarNavigation";
import { cn } from "@esparex/ui";
import Image from "next/image";
import { useAdminSidebarModel } from './useAdminSidebarModel';

function SidebarFooterMeta({ role }: { role?: string }) {
    const formattedRole = role === "superAdmin"
        ? "super admin"
        : role?.replace("_", " ") || "";
    return (
        <div className="flex items-center justify-between">
            <span className="text-caption font-medium text-foreground-subtle">v2.0.0-rc</span>
            <span className="rounded-full bg-sidebar-accent px-2 py-0.5 text-tiny font-bold uppercase tracking-widest text-foreground-subtle">
                {formattedRole}
            </span>
        </div>
    );
}

export function AdminSidebar(...args: Parameters<typeof useAdminSidebarModel>) {
    const adminSidebarModelState = useAdminSidebarModel(...args);
    const {
        isMobileOpen, setIsMobileOpen, isMinified, setIsMinified, admin, counts, sidebarRef,
        visibleModules,
    } = adminSidebarModelState;

    return (
        <>
            <div
                className={cn(
                    "fixed inset-0 z-30 bg-black/50 backdrop-blur-sm transition-opacity lg:hidden",
                    isMobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                )}
                onClick={() => setIsMobileOpen(false)}
                aria-hidden="true"
            />

            <button
                className="fixed bottom-6 right-6 z-50 rounded-full bg-primary p-4 text-white shadow-2xl transition-transform active:scale-95 lg:hidden" /* ui-guard-ignore: parallel-responsive-dom [Mobile drawer trigger button] */
                onClick={() => setIsMobileOpen((prev) => !prev)}
            >
                {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            <aside
                ref={sidebarRef}
                className={cn(
                    "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-300 ease-in-out",
                    isMobileOpen ? "translate-x-0 w-64" : "-translate-x-full w-64",
                    "lg:static lg:z-20 lg:h-full lg:shrink-0 lg:translate-x-0",
                    isMinified ? "lg:w-16" : "lg:w-64"
                )}
            >
                {/* ui-guard-ignore: parallel-responsive-dom [Single-instance sidebar expanded vs minified logo] */}
                <div className={cn("flex h-14 shrink-0 items-center border-b border-sidebar-border px-4", isMinified ? "lg:justify-center justify-between" : "justify-between")}>
                    <div className="flex items-center gap-2.5 overflow-hidden">
                        <Image
                            src="/icons/logo.png"
                            alt="Esparex Logo"
                            width={130}
                            height={32}
                            priority
                            className={cn("h-7 w-auto object-contain", isMinified && "lg:hidden")}
                        />
                        {isMinified && (
                            <span className="hidden lg:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground shadow-sm text-caption"> {/* ui-guard-ignore: parallel-responsive-dom [Minified sidebar icon] */}
                                E
                            </span>
                        )}
                    </div>

                    <div className="flex items-center">
                        <button
                            className="lg:hidden rounded-md p-1.5 text-foreground-subtle transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground cursor-pointer" /* ui-guard-ignore: parallel-responsive-dom [Mobile drawer close button] */
                            onClick={() => setIsMobileOpen(false)}
                        >
                            <X size={20} />
                        </button>

                        <button
                            className={cn("hidden lg:flex rounded-md p-1.5 text-foreground-subtle transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground cursor-pointer", isMinified && "h-9 w-9 items-center justify-center")} /* ui-guard-ignore: parallel-responsive-dom [Desktop collapse toggle] */
                            onClick={() => setIsMinified(!isMinified)}
                            aria-label={isMinified ? "Expand sidebar" : "Collapse sidebar"}
                        >
                            {isMinified ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={20} />}
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar pt-2">
                    <SidebarNavigation items={visibleModules} counts={counts} isMinified={isMinified} />
                </div>

                <div className={cn("border-t border-sidebar-border px-4 py-3", isMinified && "lg:text-center")}>
                    <div className={cn(isMinified && "lg:hidden block")}>
                        <SidebarFooterMeta role={admin?.role} />
                    </div>
                    <span className={cn("hidden select-none text-tiny font-bold tracking-widest text-foreground-subtle", isMinified && "lg:inline-block")}>
                        v2
                    </span>
                </div>
            </aside>
        </>
    );
}
