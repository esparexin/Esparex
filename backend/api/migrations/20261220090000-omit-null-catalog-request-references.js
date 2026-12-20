'use strict';

module.exports = {
    async up(db) {
        const requests = db.collection('catalog_requests');
        for (const field of ['parentBrandId', 'listingId']) {
            // Check the field itself so arrays containing null cannot match.
            await requests.updateMany(
                { $expr: { $eq: [{ $type: `$${field}` }, 'null'] } },
                { $unset: { [field]: '' } }
            );
        }
    },

    async down() {
        // Old readers accept missing references. Restoring null would also change
        // documents where the reference had always been absent.
        console.warn('Catalog request reference normalization is irreversible without a snapshot.');
    },
};
