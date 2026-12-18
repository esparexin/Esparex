#!/usr/bin/env node
/**
 * SCOPE-001 — Narrow-Scope Ownership & Blast-Radius Control.
 *
 * Mechanical enforcement for AGENTS.md §25 (pointer only — lifecycle lives in
 * `.agents/workflow/AI_WORKFLOW.md`, owners in
 * `.agents/governance/CANONICAL_OWNERSHIP_REGISTRY.json`, contract + matrix in
 * `.agents/policy_engine/POLICY_ENGINE.json`).
 *
 * Compares DECLARED SCOPE vs ACTUAL DIFF on the branch merge-base and blocks:
 *  1. Mechanically provable second owners (scroll lock, keyboard compensator,
 *     auth-sheet owner, OTP/retry matcher, removed overlay API, fullscreen
 *     contract kill, sheetScrollLock resurrection).
 *  2. High-risk shared files touched without ownership/blast-radius evidence.
 *  3. Actual diff exceeding the declared scope (undeclared high-risk or new files).
 *
 * Never blocks on file counts. Docs/evidence-only diffs pass. Repeat touches
 * warn (workflow-level re-audit), they do not fail here.
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { runStandalone, ROOT } = require('../shared');

const META = { id: 'SCOPE-001', name: 'Scope, Ownership & Blast-Radius Control', version: '1.0.0', category: 'Governance' };

function loadRegistry() {
  try {
    const raw = fs.readFileSync(path.join(ROOT, '.agents/governance/CANONICAL_OWNERSHIP_REGISTRY.json'), 'utf8');
    const data = JSON.parse(raw);
    return {
      behaviorOwnership: data.behaviorOwnership || {},
      highRiskPaths: Array.isArray(data.highRiskPaths) ? data.highRiskPaths : [],
    };
  } catch {
    return { behaviorOwnership: {}, highRiskPaths: [] };
  }
}

const { matchHighRisk, isDocsOnlyChange, scanAddedLines, scanNewFilePath, parseDeclaredScope, evaluateScope, detectOscillation, hasScopeEvidence, hasScopeOverride } = require('./scope-evidence');
function getBaseRef() {
  for (const ref of ['origin/develop', 'origin/main']) {
    try {
      execSync(`git rev-parse --verify ${ref}`, { cwd: ROOT, stdio: 'ignore' });
      try {
        return execSync(`git merge-base HEAD ${ref}`, { cwd: ROOT, encoding: 'utf8' }).trim();
      } catch {
        continue;
      }
    } catch {
      continue;
    }
  }
  try {
    return execSync('git rev-parse HEAD~1', { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

function run(val) {
  const { highRiskPaths } = loadRegistry();
  let baseSha = '';
  try {
    baseSha = getBaseRef();
  } catch {
    baseSha = '';
  }
  if (!baseSha) {
    val.info('SCOPE-001 skipped: merge base could not be resolved.');
    return;
  }

  let statusOut = '';
  try {
    statusOut = execSync(`git diff --name-status ${baseSha}...HEAD`, { cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  } catch {
    val.info('SCOPE-001 skipped: branch diff unavailable.');
    return;
  }

  const changedFiles = [];
  const newFiles = [];
  for (const line of statusOut.split('\n')) {
    if (!line.trim()) continue;
    const parts = line.trim().split(/\s+/);
    const status = parts[0].charAt(0);
    const filePath = parts[parts.length - 1];
    if (status === 'D') continue;
    const rel = filePath.replace(/\\/g, '/');
    changedFiles.push(rel);
    if (status === 'A') newFiles.push(rel);
  }

  if (changedFiles.length === 0) {
    val.info('SCOPE-001: no changed files in branch diff.');
    return;
  }
  if (changedFiles.every(isDocsOnlyChange)) {
    val.info('SCOPE-001: docs/evidence-only change — scope control not applicable.');
    return;
  }

  const highRiskTouched = changedFiles.filter((f) => matchHighRisk(f, highRiskPaths));

  // Second-owner scan over added lines.
  let addedDiff = '';
  try {
    addedDiff =
      execSync(`git diff --unified=0 ${baseSha}...HEAD -- '*.ts' '*.tsx' '*.css'`, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }) || '';
  } catch {
    addedDiff = '';
  }
  const addedByFile = new Map();
  let currentFile = '';
  for (const line of addedDiff.split('\n')) {
    const fileMatch = line.match(/^\+\+\+ b\/(.+)$/);
    if (fileMatch) {
      currentFile = fileMatch[1].replace(/\\/g, '/');
      if (!addedByFile.has(currentFile)) addedByFile.set(currentFile, []);
      continue;
    }
    if (line.startsWith('+') && !line.startsWith('+++') && currentFile) {
      addedByFile.get(currentFile).push(line.slice(1));
    }
  }
  for (const [rel, addedLines] of addedByFile.entries()) {
    for (const violation of scanAddedLines(rel, addedLines)) {
      val.error(`NEW Scope Violation [second owner]: ${violation}`);
    }
  }
  for (const rel of newFiles) {
    const resurrection = scanNewFilePath(rel);
    if (resurrection) val.error(`NEW Scope Violation [second owner]: ${resurrection}`);
  }

  // Declared-vs-actual scope.
  let evidenceText = process.env.PR_BODY || process.env.GITHUB_PR_BODY || '';
  try {
    const bodies = execSync(`git log --format=%B ${baseSha}..HEAD`, { cwd: ROOT, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
    evidenceText = `${evidenceText}\n${bodies}`;
  } catch {
    // commit bodies unavailable — PR_BODY alone still counts
  }
  const { errors, warnings } = evaluateScope({ changedFiles, newFiles, highRiskTouched, evidenceText });
  for (const e of errors) val.error(`NEW Scope Violation [scope evidence]: ${e}`);
  for (const w of warnings) val.warning(w);

  // Oscillation signal (warning only).
  try {
    const names = execSync(`git log --name-only --format= ${baseSha}..HEAD`, { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
    const counts = {};
    for (const name of names.split('\n').map((s) => s.trim()).filter(Boolean)) {
      const rel = name.replace(/\\/g, '/');
      if (matchHighRisk(rel, highRiskPaths)) counts[rel] = (counts[rel] || 0) + 1;
    }
    for (const w of detectOscillation(counts)) val.warning(w);
  } catch {
    // oscillation signal best-effort only
  }

  if (val.errors.length === 0 && highRiskTouched.length > 0) {
    val.info(`SCOPE-001: high-risk files evidenced (${highRiskTouched.join(', ')})`);
  } else if (val.errors.length === 0) {
    val.info('SCOPE-001: no high-risk scope violations (no shared owners touched without evidence)');
  }
}

if (require.main === module) {
  runStandalone(META, run);
}
module.exports = {
  meta: META,
  run,
  matchHighRisk,
  scanAddedLines,
  scanNewFilePath,
  parseDeclaredScope,
  evaluateScope,
  detectOscillation,
  hasScopeEvidence,
  hasScopeOverride,
};
