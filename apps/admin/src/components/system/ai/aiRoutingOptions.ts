"use client";

export interface CapabilityConfig {
    provider: string;
    model: string;
    temperature: number;
    maxTokens: number;
}

export interface ProviderConfig {
    enabled: boolean;
    apiKeyMasked?: string;
    hasKey?: boolean;
    defaultModel?: string;
}

export interface AiConfigData {
    capabilities?: Record<string, CapabilityConfig>;
    providers?: Record<string, ProviderConfig>;
}

export interface AICapabilityRoutingTableProps {
    capabilities: Record<string, CapabilityConfig>;
    onChange: (key: string, field: keyof CapabilityConfig, value: string | number) => void;
}

export const PROVIDER_MODELS = {
    gemini: [
        { value: "gemini-2.0-flash", label: "gemini-2.0-flash (Recommended)" },
        { value: "gemini-1.5-flash", label: "gemini-1.5-flash" },
        { value: "gemini-1.5-pro", label: "gemini-1.5-pro" },
    ],
    openai: [
        { value: "gpt-4o-mini", label: "gpt-4o-mini" },
        { value: "gpt-4o", label: "gpt-4o" },
        { value: "gpt-3.5-turbo", label: "gpt-3.5-turbo" },
    ],
    claude: [
        { value: "claude-3-5-haiku-20241022", label: "claude-3-5-haiku" },
        { value: "claude-3-5-sonnet-20241022", label: "claude-3-5-sonnet" },
        { value: "claude-3-opus-20240229", label: "claude-3-opus" },
    ],
    deepseek: [
        { value: "deepseek-chat", label: "deepseek-chat" },
        { value: "deepseek-coder", label: "deepseek-coder" },
    ],
};

export const CAPABILITY_LABELS: Record<string, { title: string; desc: string }> = {
    post_ad_title: { title: "Post Ad Title Generation", desc: "Generates concise, catchy listing titles from brand, model & condition." },
    post_ad_description: { title: "Post Ad Description Generation", desc: "Builds structured, natural seller listing descriptions." },
    device_identification: { title: "Device Identification & Suggestion", desc: "Detects brand, model, and category from catalog search inputs." },
    content_moderation: { title: "Content Moderation & Auto-Flagging", desc: "Checks listing titles & descriptions against platform safety policies." },
    spam_detection: { title: "Spam & Duplicate Detection", desc: "Evaluates listing text for automated spam patterns." },
};

export const PROVIDER_NAMES: Record<string, string> = {
    gemini: "Google Gemini",
    openai: "OpenAI",
    claude: "Anthropic Claude",
    deepseek: "DeepSeek AI",
};
