"use client";
import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Mail } from "@esparex/ui";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { adminFetch, AdminApiError } from "@/lib/api/adminClient";
import { GenericSettingsSection } from "./GenericSettingsSection";
import type { AdminSettingsSectionProps } from "./types";
import { FIELDS } from './notificationFields';

export function NotificationSettings(props: AdminSettingsSectionProps) {
  const [testEmail, setTestEmail] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const recipient = testEmail.trim();
    if (!recipient || !recipient.includes("@")) {
      setTestResult({ success: false, message: "Please enter a valid recipient email address." });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await adminFetch<{ success: boolean; message?: string }>(ADMIN_ROUTES.SYSTEM_CONFIG_TEST_EMAIL, {
        method: "POST",
        body: { recipientEmail: recipient },
      });
      setTestResult({
        success: true,
        message: res.message || `Test email sent successfully to ${recipient}`,
      });
    } catch (err: unknown) {
      setTestResult({
        success: false,
        message: AdminApiError.resolveMessage(err, "Failed to send test email. Verify SMTP settings and try again."),
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <GenericSettingsSection
        {...props}
        title="Email"
        description="SMTP delivery configuration and push notification controls."
        configPath="notifications"
        successMessage="Email settings updated"
        fields={FIELDS}
        columns={2}
      />

      <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Mail className="h-5 w-5 text-primary" />
          <h3 className="text-body font-bold text-foreground">SMTP Diagnostic Test</h3>
        </div>
        <p className="text-caption text-foreground-secondary">
          Send an automated test probe to verify that your active SMTP host, credentials, and network connectivity are operational.
        </p>

        <form onSubmit={handleTestEmail} className="flex flex-col sm:flex-row gap-3 items-start sm:items-center max-w-lg">
          <input
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="admin@example.com"
            disabled={testing}
            className="w-full rounded-lg border border-border bg-card px-3 py-2 text-body-lg md:text-body text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
          <button
            type="submit"
            disabled={testing}
            className="shrink-0 rounded-lg bg-primary px-4 py-2 text-caption font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-2"
          >
            {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {testing ? "Testing..." : "Send Test Email"}
          </button>
        </form>

        {testResult ? (
          <div
            className={`rounded-lg px-4 py-3 text-caption flex items-center gap-2 ${
              testResult.success
                ? "bg-success/10 text-success-dark border border-success/20"
                : "bg-destructive/10 text-destructive border border-destructive/20"
            }`}
          >
            {testResult.success ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
            )}
            <span>{testResult.message}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
