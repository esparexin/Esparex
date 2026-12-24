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

function evidence(label) {
  const prefix = label.toLowerCase() + ':';
  const row = lines.map(line => line.replace(/^[-*]\s+/, '')).find(line => line.toLowerCase().startsWith(prefix));
  return row?.slice(prefix.length).trim() || '';
}

const { execFileSync } = require('node:child_process');
const ts = require('typescript');
const { scope_contract: contract } = require('../../.agents/policy_engine/POLICY_ENGINE.json');
// Declared paths are parsed above. SCOPE-001 compares the actual diff and reports scope overruns.
const computed = new Set(['declaredFiles', 'actualDiff', 'scopeExceeded']);
const fields = contract.required_fields.filter(key => !computed.has(key)).map(key => {
  const label = contract.pr_fields[key];
  if (!label) throw new Error('No PR evidence label for ' + key);
  return label;
});
const seen = new Set();
for (const label of fields) {
  const field = evidence(label);
  if (field.length < 12 || new Set(field.toLowerCase().split(/\s+/)).size < 3 ||
      /^(none|n\/a|tbd|todo|placeholder|path#symbol|existing owner, alternatives|semantic duplication, dependency)\b/i.test(field) ||
      seen.has(field.toLowerCase())) errors.push('Provide distinct, concrete evidence for ' + label);
  seen.add(field.toLowerCase());
}

// Look up declarations in tracked blobs only. Do not read arbitrary paths from PR text.
const tracked = new Set(execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0'));
const refs = [...evidence(contract.pr_fields.discovery).matchAll(/([^\s#]+)#([A-Za-z_$][\w$]*)/g)];
if (!refs.length) errors.push('Cite a tracked implementation as path#symbol in Discovery.');
for (const [, file, name] of refs) {
  if (!tracked.has(file) || !/\.[cm]?[jt]sx?$/.test(file)) {
    errors.push('Unknown implementation path ' + file);
    continue;
  }
  const text = execFileSync('git', ['show', ':' + file], { encoding: 'utf8' });
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  function declares(node) {
    return (ts.isDeclarationStatement(node) || ts.isVariableDeclaration(node) || ts.isMethodDeclaration(node)) &&
      node.name?.text === name || ts.forEachChild(node, declares);
  }
  if (!declares(source)) errors.push('Missing declaration ' + file + '#' + name);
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
