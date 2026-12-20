#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { runAudit } = require('../../repository-auditor');
const { runStandalone, ROOT } = require('../shared');

const META = { id: 'AUDIT-001', name: 'Repository Auditor Baseline', version: '1.0.0', category: 'Governance' };

function run(val, context = {}) {
  if (context.knip === null) {
    val.error('Cannot verify the repository audit after a failed Knip scan.');
    return;
  }
  const reportPath = path.join(ROOT, 'audit-reports/repository-audit.json');
  try {
    const { summary } = runAudit(context.knip);
    const saved = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    if (saved.summary?.status !== 'PASS' || saved.summary.blockingViolations !== 0 || summary.status !== 'PASS') {
      val.error('Repository Auditor Report Status: FAIL. Review audit-reports/repository-audit.json.');
      return;
    }
    val.info(`Repository Auditor Verified: ${summary.transitionalModules} transitional modules [Health: ${summary.policyHealth}].`);
  } catch (error) {
    val.error(`Repository audit failed: ${error.message}`);
  }
}

if (require.main === module) {
  runStandalone(META, run);
}
module.exports = { meta: META, run };
