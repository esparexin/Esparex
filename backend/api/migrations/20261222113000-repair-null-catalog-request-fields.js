'use strict';

module.exports = {
    async up(db) {
        const requests = db.collection('catalog_requests');
        // Match scalar nulls only. Missing fields and arrays containing null are distinct.
        await requests.updateMany(
            { $expr: { $eq: [{ $type: '$requestCount' }, 'null'] } },
            { $set: { requestCount: 1 } }
        );

        // Validation writes the same normalized value to both names. Use the
        // current canonical name atomically and leave unknown names untouched.
        await requests.updateMany(
            {
                canonicalName: /\S/,
                $expr: {
                    $and: [
                        { $eq: [{ $type: '$normalizedName' }, 'null'] },
                        { $eq: [{ $type: '$canonicalName' }, 'string'] },
                    ],
                },
            },
            [{ $set: { normalizedName: '$canonicalName' } }]
        );
    },

    async down() {
        // Older readers accept both values. A reverse update could erase valid
        // names and counts, including submissions made after the migration.
        console.warn('Restoring original catalog request nulls requires the pre-migration snapshot.');
    },
};
