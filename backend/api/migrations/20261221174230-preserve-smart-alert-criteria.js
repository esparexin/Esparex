'use strict';

// Optional Smart Alert fields are written by the model. Missing values cannot
// be reconstructed from older documents. No data, indexes or validators change.
module.exports = {
    async up() {
        // Existing records remain valid without a backfill.
    },
    async down() {
        // Preserve fields written by newer clients on application rollback.
    },
};
