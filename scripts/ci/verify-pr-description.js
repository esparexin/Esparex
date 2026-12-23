#!/usr/bin/env node

// Check the repository discovery and ownership evidence in the PR template.
const prBody = process.env.PR_BODY || process.env.GITHUB_PR_BODY || '';

// If running locally or without PR body context, exit cleanly
if (!prBody || prBody.trim().length === 0) {
  if (process.env.CI && process.env.GITHUB_EVENT_NAME === 'pull_request') {
    console.error('Missing required pull request evidence.');
    process.exit(1);
  } else {
    console.log('✅ PR Description Guard: Skipped (no active PR context).');
  }
  process.exit(0);
}

const { parseDeclaredScope, hasScopeEvidence } = require('../git/esparex/scope-evidence');
const errors = [];
if (!parseDeclaredScope(prBody).length) errors.push('List the affected paths under Declared Files.');

const lines = prBody.replaceAll('**', '').split(/\r?\n/).map(line => line.trim());
const checked = lines.map(line => line.match(/^(?:[-*] )?\[[xX]\]\s+([^:]+)/)?.[1]);
for (const label of ['Phase 0 Search Executed', 'SSOT & Canonical Ownership Verified']) {
  if (!checked.includes(label)) {
    errors.push(`PR body must acknowledge "[x] ${label}".`);
  }
}

if (!hasScopeEvidence(prBody)) {
  errors.push('Provide distinct High-Risk Touched, Ownership Evidence and Blast Radius details. List named Regression Rows as check PASS or check SKIP(reason), separated by commas.');
}

if (errors.length > 0) {
  console.error('\n❌ PR Description Quality Guard Failed:');
  for (const err of errors) {
    console.error(`   - ${err}`);
  }
  console.error('\n👉 Please fill out the required checklist items from .github/PULL_REQUEST_TEMPLATE.md.\n');
  process.exit(1);
} else {
  console.log('✅ PR Description Quality Guard: Passed.');
  process.exit(0);
}
