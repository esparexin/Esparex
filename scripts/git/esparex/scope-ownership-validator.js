#!/usr/bin/env node
/**
 * SCOPE-001 — Narrow-Scope Ownership & Blast-Radius Control.
 *
 * Mechanical enforcement for AGENTS.md with owners in
 * `.agents/governance/CANONICAL_OWNERSHIP_REGISTRY.json`, contract + matrix in
 * `.agents/policy_engine/POLICY_ENGINE.json`.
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
const { runStandalone, ROOT } = require('../shared');

const META = { id: 'SCOPE-001', name: 'Scope, Ownership & Blast-Radius Control', version: '1.0.0', category: 'Governance' };

const { highRiskPaths } = require('../../../.agents/governance/CANONICAL_OWNERSHIP_REGISTRY.json');

const { matchHighRisk, scanAddedLines, scanNewFilePath, parseDeclaredScope, evaluateScope, detectOscillation, hasScopeEvidence, hasScopeOverride } = require('./scope-evidence');
const { resolveMergeBase } = require('./diff-scope');

function run(val) {
  if (!highRiskPaths?.length) throw new Error("Missing high risk ownership rules");
  const baseSha = resolveMergeBase(ROOT);
  // A rename contributes both its old and new path. Never split paths on whitespace.
  const parts = execSync('git diff --no-renames --name-status -z ' + baseSha + '...HEAD', {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
  }).split('\0');
  const changedFiles = [];
  const newFiles = [];
  for (let i = 0; i < parts.length - 1; i += 2) {
    changedFiles.push(parts[i + 1]);
    if (parts[i] === 'A') newFiles.push(parts[i + 1]);
  }

  if (changedFiles.length === 0) {
    val.info('SCOPE-001: no changed files in branch diff.');
    return;
  }
  const highRiskTouched = changedFiles.filter((f) => matchHighRisk(f, highRiskPaths));

  // Second-owner scan over added lines.
  const addedDiff = execSync(
    `git diff --unified=0 ${baseSha}...HEAD -- '*.[jt]s' '*.[jt]sx' '*.[cm][jt]s' '*.css'`,
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
  );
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
      val.error(`NEW Scope Violation: ${violation}`);
    }
  }
  for (const rel of newFiles) {
    const resurrection = scanNewFilePath(rel);
    if (resurrection) val.error(`NEW Scope Violation [second owner]: ${resurrection}`);
  }

  // Declared-vs-actual scope.
  const pullRequest = process.env.GITHUB_EVENT_NAME === 'pull_request';
  const postMerge = process.env.GITHUB_REF === 'refs/heads/main' && !pullRequest;
  if (!postMerge) {
    const evidenceText = pullRequest ? process.env.PR_BODY || '' :
      execSync('git log --format=%B ' + baseSha + '..HEAD', { cwd: ROOT, encoding: 'utf8' });
    const { errors, warnings } = evaluateScope({ changedFiles, newFiles, highRiskTouched, evidenceText });
    for (const e of errors) val.error('NEW Scope Violation [scope evidence]: ' + e);
    for (const w of warnings) val.warning(w);
  }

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
