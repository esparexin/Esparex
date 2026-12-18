import { getAiConfig } from '../../config/ai';
import { AiErrorCode } from '@esparex/contracts/v1/common/enums';
import { getCache } from '../../utils/redisCache';
import { AIServiceFailure } from '../../services/ai/aiFallback';

export type AIRequestType = 'identify' | 'generate' | 'moderate';

export type AIRequestBody = {
    type?: string;
    context?: Record<string, unknown>;
    image?: string;
};

export type AIServiceSuccess = {
    ok: true;
    data: Record<string, unknown>;
};

export type AIServiceResult = AIServiceSuccess | AIServiceFailure;

export type ExecuteAiRequestInput = {
    type: AIRequestType;
    context: Record<string, unknown>;
    image?: string;
    contextText: string;
};

export const AI_QUOTA_CACHE_KEY = 'sys:ai:quota_exhausted';

export const AI_QUOTA_COOLDOWN_SECONDS = 60;

export const isAIRequestType = (value: unknown): value is AIRequestType =>
    value === 'identify' || value === 'generate' || value === 'moderate';

export const getAiContext = (body: AIRequestBody): {
    context: Record<string, unknown>;
    image?: string;
    contextText: string;
} => {
    const context = body?.context && typeof body.context === 'object' ? body.context : {};
    const rootImage = typeof body?.image === 'string' ? body.image : undefined;
    const contextImage = typeof context.image === 'string' ? context.image : undefined;
    const image = rootImage || contextImage;
    const contextText = typeof context.text === 'string' ? context.text : '';

    return { context, image, contextText };
};

export const toServiceFailure = (response: AIServiceFailure): AIServiceFailure => response;

export const hasKeyForProvider = (providerName: string, config: { geminiApiKey?: string; openAiApiKey?: string; claudeApiKey?: string; deepseekApiKey?: string }): boolean => {
    switch (providerName.toLowerCase()) {
        case 'gemini':
            return Boolean(config.geminiApiKey);
        case 'openai':
            return Boolean(config.openAiApiKey);
        case 'claude':
        case 'anthropic':
            return Boolean(config.claudeApiKey);
        case 'deepseek':
            return Boolean(config.deepseekApiKey);
        default:
            return false;
    }
};

export const getStatus = async (): Promise<{ available: boolean; reason: string | null; retryAfter: number }> => {
    const config = await getAiConfig();
    const hasAnyKey = Boolean(config.geminiApiKey || config.openAiApiKey || config.claudeApiKey || config.deepseekApiKey);
    if (!hasAnyKey) {
        return { available: false, reason: AiErrorCode.AI_UNAVAILABLE, retryAfter: 0 };
    }

    const quotaExhausted = await getCache(AI_QUOTA_CACHE_KEY);
    if (quotaExhausted) {
        return { available: false, reason: AiErrorCode.AI_QUOTA_EXHAUSTED, retryAfter: AI_QUOTA_COOLDOWN_SECONDS };
    }

    return { available: true, reason: null, retryAfter: 0 };
};
