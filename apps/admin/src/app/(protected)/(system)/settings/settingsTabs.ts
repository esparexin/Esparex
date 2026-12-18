"use client";
import { Bell, Cpu, CreditCard, Globe, ListChecks, Search, Shield, Settings, type LucideIcon } from "@esparex/ui";

export type SettingsTab =
  | "platform"
  | "listing"
  | "moderation"
  | "notifications"
  | "payments"
  | "security"
  | "location"
  | "monetization";

export const SETTINGS_TABS: Array<{ key: SettingsTab; label: string; icon: LucideIcon }> = [
  { key: "platform", label: "Platform", icon: Globe },
  { key: "listing", label: "Listing Rules", icon: ListChecks },
  { key: "moderation", label: "Moderation", icon: Cpu },
  { key: "notifications", label: "Email", icon: Bell },
  { key: "payments", label: "Payments", icon: CreditCard },
  { key: "monetization", label: "Monetization & Ads", icon: Settings },
  { key: "security", label: "Security", icon: Shield },
  { key: "location", label: "Search & Location", icon: Search },
];

export const isSettingsTab = (value: string | null): value is SettingsTab =>
  SETTINGS_TABS.some((tab) => tab.key === value);
