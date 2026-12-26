"use client";
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { FormProvider } from "react-hook-form";
import { cn } from "../utils";
import { useFormField, FormItem, FieldRoot } from './FormContext';

const Form = FormProvider;

// A field stays quiet until its first blur, then follows edits before and after submit.
export const liveFieldValidation = {
  mode: "onTouched",
  reValidateMode: "onChange",
} as const;

const FieldLabel = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }
>(({ className, required, children, ...props }, ref) => {
  const { formItemId, setRequired } = useFormField();
  React.useEffect(() => {
    setRequired(required);
    return () => setRequired(undefined);
  }, [required, setRequired]);

  return (
    <label
      ref={ref}
      htmlFor={formItemId}
      className={cn(
        "text-small font-medium leading-none text-foreground-secondary peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
        className
      )}
      {...props}
    >
      {children}
      {required && <span className="text-destructive ml-1" aria-hidden="true">*</span>}
    </label>
  );
});

FieldLabel.displayName = "FieldLabel";

const FieldControl = React.forwardRef<
  React.ElementRef<typeof Slot>,
  React.ComponentPropsWithoutRef<typeof Slot> & { animateOnError?: boolean }
>(({ animateOnError, className, ...props }, ref) => {
  const { error, formItemId, descriptionId, messageId, required } = useFormField();

  return (
    <Slot
      ref={ref}
      id={formItemId}
      aria-describedby={[descriptionId, messageId].filter(Boolean).join(" ") || undefined}
      aria-required={required}
      aria-invalid={!!error}
      aria-errormessage={error ? messageId : undefined}
      className={cn(className, error && animateOnError && "animate-[shake_0.28s_ease-in-out]")}
      {...props}
    />
  );
});

FieldControl.displayName = "FieldControl";

const FieldDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => {
  const { formDescriptionId, setDescriptionId } = useFormField();
  const id = props.id ?? formDescriptionId;
  React.useEffect(() => {
    setDescriptionId(id);
    return () => setDescriptionId(undefined);
  }, [id, setDescriptionId]);

  return (
    <p
      ref={ref}
      id={formDescriptionId}
      className={cn("text-caption text-muted-foreground", className)}
      {...props}
    />
  );
});

FieldDescription.displayName = "FieldDescription";

const FieldHint = FieldDescription;

const FieldMessage = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, children, ...props }, ref) => {
  const { error, formMessageId, setMessageId } = useFormField();
  const body = error?.message || children;
  const id = body ? props.id ?? formMessageId : undefined;
  React.useEffect(() => {
    setMessageId(id);
    return () => setMessageId(undefined);
  }, [id, setMessageId]);

  if (!body) return null;

  return (
    <p
      ref={ref}
      id={formMessageId}
      role="alert"
      className={cn("text-caption font-medium text-destructive", className)}
      {...props}
    >
      {body}
    </p>
  );
});

FieldMessage.displayName = "FieldMessage";

const FieldCounter = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement> & { current: number; max: number }
>(({ className, current, max, ...props }, ref) => {
  return (
    <p
      ref={ref}
      className={cn(
        "text-caption text-right mt-1",
        current > max ? "text-destructive" : "text-foreground-subtle",
        className
      )}
      {...props}
    >
      {current} / {max}
    </p>
  );
});

FieldCounter.displayName = "FieldCounter";

export {
  useFormField, Form, FormItem, FieldRoot,
  FieldLabel,
  FieldControl,
  FieldDescription,
  FieldHint,
  FieldMessage,
  FieldCounter,
};
