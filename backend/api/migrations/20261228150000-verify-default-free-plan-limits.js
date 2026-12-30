'use strict';

// Read the BSON document directly: schema defaults would mask missing Admin input.
// A successful migration records readiness in migrate-mongo's changelog only.
async function verifyDefault(db, fields) {
    const plans = await db.collection('plans').find(
        { active: true, isDefault: true },
        { projection: { type: 1, isSystemPlan: 1, limits: 1 } }
    ).limit(2).toArray();
    const [plan] = plans;
    if (plans.length !== 1 || plan.type !== 'FREE_DEFAULT' || !plan.isSystemPlan) {
        throw new Error('Expected exactly one active system Default Free Plan');
    }
    const invalid = fields.filter(key => {
        const value = plan.limits?.[key];
        return !Number.isSafeInteger(value) || value < 0;
    });
    if (invalid.length) {
        throw new Error('Configure the Default Free Plan in Admin before rollout: ' + invalid.join(', '));
    }
}

module.exports = {
    up(db) {
        return verifyDefault(db, ['maxAds', 'maxServices', 'maxParts', 'smartAlerts']);
    },
    down(db) {
        // Verify the prior monthly posting configuration and keep all Admin edits.
        return verifyDefault(db, ['maxAds']);
    },
};
