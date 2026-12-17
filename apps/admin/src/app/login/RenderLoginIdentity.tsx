"use client";
import { Mail, FieldRoot, FormItem, FieldControl, FieldLabel, FieldMessage, InputGroup, InputPrefix, Input } from "@esparex/ui";
import { useAdminLogin, type LoginFormValues } from './useAdminLogin';

export function renderLoginIdentity(adminLoginState: ReturnType<typeof useAdminLogin>) {
    const { submitting } = adminLoginState;
    return (
        <FieldRoot<LoginFormValues, "email">
          name="email"
          render={({ field }) => (
            <FormItem className="gap-0 space-y-1.5">
              <FieldLabel className="text-caption font-semibold text-foreground-secondary ml-0.5">
                Email Address
              </FieldLabel>
              <InputGroup>
                <InputPrefix>
                  <Mail size={18} className="text-foreground-subtle" />
                </InputPrefix>
                <FieldControl animateOnError>
                  <Input
                    placeholder="Your admin email address"
                    type="email"
                    autoComplete="username"
                    className="pl-10 h-11 text-body-lg md:text-body bg-background/50 focus:bg-background transition-colors"
                    disabled={submitting}
                    {...field}
                  />
                </FieldControl>
              </InputGroup>
              <FieldMessage className="ml-0.5 text-caption" />
            </FormItem>
          )}
        />
    );
}
