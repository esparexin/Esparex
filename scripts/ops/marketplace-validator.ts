/**
 * Esparex Daily Marketplace Activity Engine - Pre-Flight Validator
 * Validates manifests against canonical DB, S3 image rules, and catalog SSOT.
 */
import { DailyManifestInput, ValidationItemResult, DailyExecutionManifest } from './marketplace-types';
import { type ValidationContext, validateBusiness, validateAd, validateService, validateSparePart, validateSmartAlert } from './marketplace-item-validation';

export { type ValidationContext, validateBusiness, validateAd, validateService, validateSparePart, validateSmartAlert } from './marketplace-item-validation';
export async function validateDailyManifest(
    manifest: DailyManifestInput,
    ctx: ValidationContext
): Promise<DailyExecutionManifest> {
    const results: ValidationItemResult[] = [];
    const validBizCodes = new Set<string>();

    for (const biz of manifest.businesses) {
        const res = await validateBusiness(biz, ctx);
        results.push(res);
        if (res.isValid) validBizCodes.add(biz.code);
    }
    for (const ad of manifest.ads) {
        results.push(await validateAd(ad, ctx));
    }
    for (const svc of manifest.services) {
        results.push(await validateService(svc, validBizCodes, ctx));
    }
    for (const part of manifest.spareParts) {
        results.push(await validateSparePart(part, validBizCodes, ctx));
    }
    for (const alert of manifest.smartAlerts) {
        results.push(await validateSmartAlert(alert, ctx));
    }

    const countByType = (type: string, valid: boolean) =>
        results.filter(r => r.type === type && r.isValid === valid).length;

    const vAds = countByType('ad', true);
    const vBiz = countByType('business', true);
    const vSvc = countByType('service', true);
    const vParts = countByType('spare_part', true);
    const vAlerts = countByType('smart_alert', true);

    const rAds = countByType('ad', false);
    const rBiz = countByType('business', false);
    const rSvc = countByType('service', false);
    const rParts = countByType('spare_part', false);
    const rAlerts = countByType('smart_alert', false);

    const reasons = results.filter(r => !r.isValid).map(r => `[${r.type.toUpperCase()}:${r.code}] ${r.rejectionReason}`);

    return {
        date: manifest.date,
        environment: manifest.environment,
        targets: { ads: 100, businesses: 50, services: 50, spareParts: 50, smartAlerts: 25, total: 275 },
        verified: { ads: vAds, businesses: vBiz, services: vSvc, spareParts: vParts, smartAlerts: vAlerts, total: vAds + vBiz + vSvc + vParts + vAlerts },
        rejected: { ads: rAds, businesses: rBiz, services: rSvc, spareParts: rParts, smartAlerts: rAlerts, total: rAds + rBiz + rSvc + rParts + rAlerts },
        shortages: {
            ads: Math.max(0, 100 - vAds),
            businesses: Math.max(0, 50 - vBiz),
            services: Math.max(0, 50 - vSvc),
            spareParts: Math.max(0, 50 - vParts),
            smartAlerts: Math.max(0, 25 - vAlerts),
            total: Math.max(0, 275 - (vAds + vBiz + vSvc + vParts + vAlerts)),
            reasons
        },
        createdSummary: { ads: 0, businesses: 0, services: 0, spareParts: 0, smartAlerts: 0, total: 0 },
        results
    };
}
