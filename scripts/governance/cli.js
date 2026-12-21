const { validateSchema } = require('./validate-schema');
const { validateReferences } = require('./validate-references');
const { validateDag } = require('./validate-dag');
const { generateLedger } = require('./build-ledger');
const { buildManifest } = require('./build-manifest');
const { isDeepStrictEqual } = require('node:util');

const command = process.argv[2];
if (command === 'graph') {
  console.log('DAG visualization not yet implemented.');
  process.exit(0);
}
if (!['validate', 'generate', 'check'].includes(command)) {
  console.error('Expected validate, generate or check.');
  process.exit(1);
}

validateSchema();
validateReferences();
validateDag();

if (command === 'generate') {
  generateLedger();
  buildManifest();
} else if (command === 'check') {
  // Exercise ledger rendering without tracking a second copy of the evidence.
  generateLedger(false);
  const current = require('../../governance/release/release.manifest.json');
  if (!isDeepStrictEqual(current, buildManifest(false))) {
    console.error('Release manifest is out of sync. Run npm run governance:generate and review the changes.');
    process.exit(1);
  }
  console.log('Release evidence and waiver manifest verified.');
}
