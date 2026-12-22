/**
 * Local Vision Moderation Provider (PR 2)
 *
 * Implements ImageModerationProvider by delegating safety & object detection inference
 * to local model adapters registered inside ModerationModelRegistry.
 */
import { ImageModerationProvider, ImageModerationRequest, ImageModerationResponse, ModerationProviderOptions } from '../types';
import { ModerationModelRegistry } from '../registry/ModerationModelRegistry';
import logger from '../../../../utils/logger';

interface SafetyPredictionResult {
    adultScore?: number;
    violenceScore?: number;
    racyScore?: number;
    goreScore?: number;
}

interface ObjectDetectionPredictionResult {
    labels?: string[];
}

export class LocalVisionModerationProvider implements ImageModerationProvider {
    readonly providerName = 'LocalVisionModerationProvider';
    private registry: ModerationModelRegistry;

    constructor(registry: ModerationModelRegistry = new ModerationModelRegistry()) {
        this.registry = registry;
    }

    async moderateImage(
        request: ImageModerationRequest,
        _options?: ModerationProviderOptions
    ): Promise<ImageModerationResponse> {
        const startTime = Date.now();
        const scores = { adultScore: 0, violenceScore: 0, racyScore: 0, goreScore: 0 };
        const labels: string[] = [];
        let ranSafety = false;
        let incomplete = false;

        try {
            // Resolve registered safety model adapters
            const safetyAdapters = this.registry.getAdaptersByType<ImageModerationRequest, SafetyPredictionResult>('safety');
            for (const adapter of safetyAdapters) {
                if (!adapter.isLoaded()) {
                    incomplete = true;
                    continue;
                }
                const result = await adapter.predict(request);
                ranSafety = true;
                for (const key of Object.keys(scores) as (keyof typeof scores)[]) {
                    const score = result?.[key];
                    if (typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 1) {
                        incomplete = true;
                        continue;
                    }
                    scores[key] = Math.max(scores[key], score);
                }
            }

            // Resolve registered object detection model adapters
            const objectAdapters = this.registry.getAdaptersByType<ImageModerationRequest, ObjectDetectionPredictionResult>('object_detection');
            for (const adapter of objectAdapters) {
                if (!adapter.isLoaded()) {
                    incomplete = true;
                    continue;
                }
                const result = await adapter.predict(request);
                if (Array.isArray(result?.labels)) {
                    const detected = result.labels.filter(label => typeof label === 'string' && label.trim());
                    if (!detected.length || detected.length !== result.labels.length) incomplete = true;
                    labels.push(...detected);
                } else {
                    incomplete = true;
                }
            }
        } catch {
            incomplete = true;
            logger.warn('[LocalVisionModerationProvider] Inference failed. Manual review required.');
        }

        const latencyMs = Date.now() - startTime;

        return {
            provider: this.providerName,
            requiresReview: incomplete || !ranSafety || labels.length === 0,
            latencyMs,
            ...scores,
            labels: Array.from(new Set(labels)),
            signals: [
                {
                    classifier: this.providerName,
                    score: Math.max(...Object.values(scores)),
                    details: {
                        registeredModelsCount: this.registry.listRegisteredModels().length,
                    },
                },
            ],
        };
    }
}
