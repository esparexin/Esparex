#!/usr/bin/env node
const { Validation, formatReport } = require('./shared');

const checks = [
  require('./workspace-check'),
  require('./secret-scan'),
  require('./binary-check'),
  require('./lockfile-check'),
  require('./esparex/branch-protection'),
  require('./esparex/route-validator'),
  require('./esparex/contract-validator'),
  require('./esparex/env-validator'),
  require('./esparex/ssot-validator'),
  require('./esparex/architecture-validator'),
  require('./esparex/governance-guards-validator'),
  require('./esparex/scope-ownership-validator'),
  require('./esparex/architecture-platform-validator'),
  require('./esparex/duplicate-validator'),
  require('./esparex/knip-validator'),
  require('./esparex/circular-validator'),
  require('./esparex/dependency-validator'),
  require('./esparex/auditor-validator'),
  require('./esparex/ui-validator'),
  require('./esparex/script-validator'),
  require('./esparex/guard-wiring-validator'),
  require('./esparex/exports-surface-validator'),
  require('./esparex/doc-conformance-validator'),
];

const results = [];
const context = {}; // Share evidence only within this invocation.

for (const mod of checks) {
  const val = new Validation(mod.meta);
  const start = Date.now();
  try {
    mod.run(val, context);
  } catch (e) {
    val.error(`Validator error: ${e.message}`);
  }
  val.elapsedMs = Date.now() - start;
  results.push(val);
}

const { recordTelemetry } = require('../policy/telemetry-recorder');

const report = formatReport(results);
console.log(report);

const hasBlockers = results.some(r => r.errors.length > 0);

try {
  recordTelemetry(results, hasBlockers);
} catch {
  // Telemetry recording must be non-blocking
}

process.exit(hasBlockers ? 1 : 0);
