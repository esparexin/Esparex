"use client";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import Link from "next/link";
import { Lock, Eye, EyeOff, FieldRoot, FormItem, FieldControl, FieldLabel, FieldMessage, InputGroup, InputPrefix, InputSuffix, Input } from "@esparex/ui";
import { useAdminLogin, type LoginFormValues } from './useAdminLogin';

export function renderLoginPassword(adminLoginState: ReturnType<typeof useAdminLogin>) {
    const { showPassword, setShowPassword, submitting } = adminLoginState;
    return (
        <FieldRoot<LoginFormValues, "password">
          name="password"
          render={({ field }) => (
            <FormItem className="gap-0 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <FieldLabel className="text-caption font-semibold text-foreground-secondary ml-0.5">
                  Password
                </FieldLabel>
                <Link
                  href={ADMIN_UI_ROUTES.forgotPassword()}
                  className="text-caption font-medium text-primary hover:text-primary/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                >
                  Forgot password?
                </Link>
              </div>
              <InputGroup>
                <InputPrefix>
                  <Lock size={18} className="text-foreground-subtle" />
                </InputPrefix>
                <FieldControl animateOnError>
                  <Input
                    placeholder="••••••••••••"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    className="pl-10 pr-10 h-11 text-body-lg md:text-body bg-background/50 focus:bg-background transition-colors"
                    disabled={submitting}
                    {...field}
                  />
                </FieldControl>
                <InputSuffix>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="flex items-center justify-center h-full w-full rounded-sm text-foreground-subtle hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </InputSuffix>
              </InputGroup>
              <FieldMessage className="ml-0.5 text-caption" />
            </FormItem>
          )}
        />
    );
}
