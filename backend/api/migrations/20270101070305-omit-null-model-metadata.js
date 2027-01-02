'use strict';

// Frozen to the User model binding and optional fields at this migration version.
// Confirm the cluster and a recoverable snapshot before an approved run.
function planModelMetadataCleanup(databaseName) {
    if (databaseName !== 'esparex_user') {
        throw new Error('Catalog model metadata cleanup requires esparex_user');
    }

    // Each write rechecks its own field. Missing values, arrays containing null
    // and values supplied by concurrent edits must survive retries.
    const operations = ['variantType', 'suggestedBy', 'rejectionReason'].map(field => ({
        updateMany: {
            filter: { $expr: { $eq: [{ $type: '$' + field }, 'null'] } },
            update: { $unset: { [field]: '' } },
        },
    }));
    return { collection: 'models', operations };
}

module.exports = {
    planModelMetadataCleanup,
    async up(db) {
        const { collection, operations } = planModelMetadataCleanup(db.databaseName);
        await db.collection(collection).bulkWrite(operations, { ordered: true });
    },

    async down() {
        // Previous readers accept absent fields. Recreating nulls would also
        // affect originally absent fields and could overwrite later edits.
        throw new Error('Exact restoration requires the verified pre-migration snapshot.');
    },
};
