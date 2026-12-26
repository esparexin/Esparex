"use client";
import * as React from "react";
import { Controller, ControllerProps, FieldPath, FieldValues, useFormContext } from "react-hook-form";
import { Stack } from "../layout/Stack";

type FieldContextValue = {
  id: string;
  name: string;
};

const FieldContext = React.createContext<FieldContextValue>({} as FieldContextValue);

export const FieldRoot = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
>({
  ...props
}: ControllerProps<TFieldValues, TName>) => {
  return (
    <FieldContext.Provider value={{ name: props.name, id: props.name }}>
      <Controller {...props} />
    </FieldContext.Provider>
  );
};

export const useFormField = () => {
  const fieldContext = React.useContext(FieldContext);
  const itemContext = React.useContext(FormItemContext);
  const formContext = useFormContext();

  if (!fieldContext) {
    throw new Error("useFormField should be used within <FieldRoot>");
  }

  const { id } = itemContext;

  const fieldState = formContext ? formContext.getFieldState(fieldContext.name, formContext.formState) : null;
  const formState = formContext?.formState;

  return {
    name: fieldContext.name,
    ...itemContext,
    formItemId: `${id}-form-item`,
    formDescriptionId: `${id}-form-item-description`,
    formMessageId: `${id}-form-item-message`,
    error: fieldState?.error,

    // Extended validation states
    pristine: formState?.isDirty === false,
    dirty: fieldState?.isDirty,
    touched: fieldState?.isTouched,
    valid: fieldState && !fieldState.error,
    invalid: fieldState && !!fieldState.error,
    submitted: formState?.isSubmitted,
    submitSuccessful: formState?.isSubmitSuccessful,
    submitFailed: formState?.submitCount ? formState.submitCount > 0 && !formState.isSubmitSuccessful : false,
    validating: formState?.isValidating,
    pending: formState?.isLoading,
  };
};

type FormItemContextValue = {
  id: string;
  required?: boolean;
  setRequired: (value?: boolean) => void;
  descriptionId?: string;
  setDescriptionId: (value?: string) => void;
  messageId?: string;
  setMessageId: (value?: string) => void;
};

const FormItemContext = React.createContext<FormItemContextValue>({} as FormItemContextValue);

export const FormItem = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => {
  const id = React.useId();
  const [required, setRequired] = React.useState<boolean>();
  const [descriptionId, setDescriptionId] = React.useState<string>();
  const [messageId, setMessageId] = React.useState<string>();

  return (
    <FormItemContext.Provider value={{ id, required, setRequired, descriptionId, setDescriptionId, messageId, setMessageId }}>
      <Stack gap="sm" ref={ref} className={className} {...props} />
    </FormItemContext.Provider>
  );
});

FormItem.displayName = "FormItem";
