import type { ReactNode } from "react";

type ActionButtonProps = {
    label: string;
    ariaLabel: string;
    className: string;
    onClick: () => void;
    children: ReactNode;
};

export function ActionButton({ label, ariaLabel, className, onClick, children }: ActionButtonProps) {
    return (
        <div className="group/btn relative">
            <button
                type="button"
                onClick={onClick}
                className={`rounded-md p-2 transition-colors ${className}`}
                aria-label={ariaLabel}
            >
                {children}
            </button>
            <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-foreground px-2 py-1 text-tiny font-medium text-background opacity-0 transition-opacity group-hover/btn:opacity-100">
                {label}
            </span>
        </div>
    );
}
