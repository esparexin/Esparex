import * as React from "react";
import { cn } from "../utils";
import { useFieldControlProps } from "./Field";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    const control = useFieldControlProps(props);

    return (
      <textarea
        {...props}
        {...control}
        className={cn(
          "flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-body-lg md:text-body text-foreground shadow-sm placeholder:text-foreground-subtle focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 focus-visible:aria-invalid:ring-destructive focus-visible:aria-invalid:ring-[3px]",
          className
        )}
        ref={ref}
      />
    );
  }
);
Textarea.displayName = "Textarea";
