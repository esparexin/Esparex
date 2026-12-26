import * as React from "react";
import { cn } from "../utils";
import { useFieldControlProps } from "./Field";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    const control = useFieldControlProps(props);

    return (
      <input
        type={type}
        {...props}
        {...control}
        className={cn(
          "flex h-11 w-full rounded-xl border border-input bg-background px-3 py-1 text-body-lg md:text-body text-foreground shadow-sm transition-colors file:border-0 file:bg-transparent file:text-body file:font-medium placeholder:text-foreground-subtle focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 focus-visible:aria-invalid:ring-destructive focus-visible:aria-invalid:ring-[3px]",
          className
        )}
        ref={ref}
      />
    );
  }
);
Input.displayName = "Input";
