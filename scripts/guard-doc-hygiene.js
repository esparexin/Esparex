#!/usr/bin/env node

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path').posix;
const { physicalLines } = require('./policy/source-limits.cjs');
const { pillars } = require('../governance/tier-a-enforcement.json');

const required = new Set([
  ...Object.keys(pillars),
  'SECURITY.md',
  'ENVIRONMENT_VARIABLES.md',
  '.github/PULL_REQUEST_TEMPLATE.md',
]);

const AUDIT_REPORTS_ALLOWLIST = new Set([
  'repository-audit.json',
  'repository-audit.md',
  'repository-audit-summary.md',
  'jscpd-report.json',
]);

const obsolete = [
  /mandatory responsibility audit scoring|must complete a scored responsibility audit/i,
  /single authoritative engineering governance document/i,
  /^1\.\s+\*\*UI Foundation Blueprint \(SSOT\)\*\*/m,
  /serves as the Single Source of Truth \(SSOT\) for UI tokens/i,
  /AI_WORKFLOW\.md|--allow-empty|mandatory empty opening commit/i,
  /(?:must|required to) (?:open|create) (?:a )?draft PR before implementation/i,
];

function checkDocuments(files, read) {
  const tracked = new Set(files);
  const errors = [];
  const owners = new Map();
  for (const file of tracked) {
    if (/\.(?:md(?:x|own)?|markdown|mkdn?)$/i.test(file) && !required.has(file)) {
      errors.push(file + ': unauthorized document');
    }
  }
  for (const file of required) {
    if (!tracked.has(file)) {
      errors.push(file + ': missing required document');
      continue;
    }
    const text = read(file);
    if (!text.trim()) errors.push(file + ': empty document');
    if (pillars[file] && physicalLines(text) > pillars[file]) {
      errors.push(file + ': exceeds ' + pillars[file] + ' lines');
    }
    if (file === 'AGENTS.md') {
      for (const skill of Object.keys(pillars).filter(name => name.endsWith('/SKILL.md'))) {
        if (!text.includes('](' + skill + ')')) errors.push('AGENTS.md must link ' + skill);
      }
    }
    if (file.endsWith('/SKILL.md')) {
      const name = path.basename(path.dirname(file));
      const metadata = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
      if (!metadata?.split(/\r?\n/).includes('name: ' + name) || !/^description:[ \t]*\S/m.test(metadata)) {
        errors.push(file + ': restore skill name and description for discovery');
      }
    }
    if (pillars[file]) {
      for (const line of text.replace(/\r?\n {2}(?=\S)/g, ' ').split(/\r?\n/)) {
        if (!line.startsWith('- ')) continue;
        const rule = line.trim().replace(/\s+/g, ' ');
        if (owners.has(rule)) errors.push(file + ': duplicate instruction from ' + owners.get(rule));
        owners.set(rule, file);
      }
    }
    for (const pattern of obsolete) {
      if (pattern.test(text)) errors.push(file + ': obsolete instruction ' + pattern);
    }
    for (const [, target] of text.replace(/`[^`\n]+`/g, '').matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
      if (/^[a-z]+:/i.test(target)) continue;
      const resolved = path.join(path.dirname(file), target).replace(/\/$/, '');
      if (!tracked.has(resolved) && !files.some(name => name.startsWith(resolved + '/'))) {
        errors.push(file + ': broken reference ' + target);
      }
    }
  }
  return errors;
}

module.exports = { checkDocuments };

if (require.main === module) {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0');
  const failures = checkDocuments(files, file => {
    if (!fs.lstatSync(file).isFile()) throw new Error(file + ': expected regular file');
    return fs.readFileSync(file, 'utf8');
  });

  const auditReportsDir = 'audit-reports';
  if (fs.existsSync(auditReportsDir)) {
    for (const entry of fs.readdirSync(auditReportsDir)) {
      if (entry.startsWith('.')) continue;
      if (!AUDIT_REPORTS_ALLOWLIST.has(entry)) {
        failures.push(
          `audit-reports/${entry} is not a canonical generator output ` +
          `(${[...AUDIT_REPORTS_ALLOWLIST].join(', ')}).`
        );
      }
    }
  }

  if (failures.length > 0) {
    console.error('❌ Doc hygiene guard failed.');
    for (const failure of failures) console.error(`- ${failure}`);
    process.exit(1);
  }
  console.log('✅ Doc hygiene guard passed.');
}
