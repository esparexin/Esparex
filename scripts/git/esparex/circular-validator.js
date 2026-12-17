#!/usr/bin/env node
const { execFileSync } = require('child_process');
const { runStandalone, ROOT } = require('../shared');

const META = { id: 'CIRC-001', name: 'Circular Dependency Validation', version: '1.0.0', category: 'Architecture' };

function run(val) {
  try {
    // Keep the scanned workspaces identical to the hosted circular dependency check.
    execFileSync('npm', ['run', 'guard:circular'], {
      cwd: ROOT,
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'pipe']
    });
    val.info('Zero circular dependencies detected across configured workspaces');
  } catch (e) {
    val.error(`Madge check failed: ${e.stdout || ''}${e.stderr || e.message}`);
  }
}

if (require.main === module) {
  runStandalone(META, run);
}
module.exports = { meta: META, run };
