import type { DuplicateCandidate, ModerationIntelligenceHint } from './types';
import { normalizeCatalogSearchText, compact, getTransliterationConfidence, isSuspiciousQueryPattern } from './transliteration';
import { telemetry } from './telemetry';
import { clamp01 } from './trustScoring';

export const getDocValue = (item: Record<string, unknown>, field: string): string => {
    const value = field.split('.').reduce<unknown>((current, key) => {
        if (!current || typeof current !== 'object') return undefined;
        return (current as Record<string, unknown>)[key];
    }, item);
    if (Array.isArray(value)) return value.map(String).join(' ');
    return value == null ? '' : String(value);
};

export function buildModerationIntelligenceHints(params: { input: string; candidates: Array<Record<string, unknown>>; proposedAliases?: string[]; proposedSynonyms?: string[] }): ModerationIntelligenceHint[] {
    const hints: ModerationIntelligenceHint[] = [];
    const normalizedInput = normalizeCatalogSearchText(params.input);
    for (const duplicate of detectDuplicateCandidates(params.input, params.candidates).filter((d) => d.confidence >= 0.55).slice(0, 3)) {
        hints.push({ type: duplicate.confidence > 0.8 ? 'canonical_merge_suggestion' : 'duplicate_suggestion', severity: duplicate.confidence > 0.8 ? 'critical' : 'warning', confidence: duplicate.confidence, message: `Potential canonical overlap with ${duplicate.label}`, targetId: duplicate.id });
    }
    for (const alias of params.proposedAliases ?? []) {
        const aliasConfidence = getTransliterationConfidence(alias, normalizedInput);
        if (isSuspiciousQueryPattern(alias) || alias.length > 80 || aliasConfidence < 0.2) {
            telemetry.aliasPollutionSignals++;
            hints.push({ type: 'suspicious_alias', severity: 'warning', confidence: clamp01(1 - aliasConfidence, 0.7), message: `Alias requires moderator review before it can influence search: ${alias}` });
        }
    }
    for (const synonym of params.proposedSynonyms ?? []) {
        const synonymConfidence = getTransliterationConfidence(synonym, normalizedInput);
        if (synonymConfidence > 0 && synonymConfidence < 0.62) {
            hints.push({ type: 'transliteration_conflict', severity: 'warning', confidence: clamp01(1 - synonymConfidence, 0.6), message: `Synonym may conflict with canonical transliteration: ${synonym}` });
        }
    }
    if (detectDuplicateCandidates.length === 0 && normalizedInput.split(' ').length <= 1) {
        hints.push({ type: 'low_confidence_lineage', severity: 'info', confidence: 0.52, message: 'Canonical lineage has limited context; verify category and parent before approval.' });
    }
    return hints;
}

export function detectDuplicateCandidates(input: string, items: Array<Record<string, unknown>>, fields: string[] = ['name', 'displayName', 'canonicalName', 'slug', 'aliases', 'synonyms']): DuplicateCandidate[] {
    const normalizedInput = normalizeCatalogSearchText(input);
    const inputCompact = compact(normalizedInput);
    if (inputCompact.length < 3) return [];
    return items.flatMap((item) => {
        let score = 0; const reasons: string[] = [];
        for (const field of fields) {
            const normalizedValue = normalizeCatalogSearchText(getDocValue(item, field));
            const valueCompact = compact(normalizedValue);
            if (!valueCompact) continue;
            if (valueCompact === inputCompact) { score += 100; reasons.push(`${field}:exact-normalized`); }
            else if (valueCompact.includes(inputCompact) || inputCompact.includes(valueCompact)) { score += 45; reasons.push(`${field}:contains-normalized`); }
        }
        if (score < 45) return [];
        return [{ id: String(item._id ?? item.id ?? ''), label: String(item.displayName ?? item.name ?? item.canonicalName ?? ''), score, confidence: clamp01(score / 145, 0.45), reasons }];
    }).sort((a, b) => b.score - a.score).slice(0, 5);
}
