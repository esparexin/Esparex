import { type EsparexRequestConfig } from '@/lib/api/client';
import { type ServerFetchOptions } from './server';

export interface BusinessRequestOptions {
    fetchOptions?: ServerFetchOptions;
    headers?: Record<string, string>;
    requestConfig?: EsparexRequestConfig;
}

export function shouldLogBusinessApiError(
    options?: EsparexRequestConfig | BusinessRequestOptions
): boolean {
    if (!options) return true;

    if ('requestConfig' in options) {
        return options.requestConfig?.silent !== true;
    }

    if ('silent' in options) {
        return (options as EsparexRequestConfig).silent !== true;
    }

    return true;
}
