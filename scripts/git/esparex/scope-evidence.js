function globToRegExp(glob) {
  const escaped = glob
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '___GLOB_STAR_STAR___')
    .replace(/\*/g, '[^/]*')
    .replace(/___GLOB_STAR_STAR___/g, '.*');
  return new RegExp(`^${escaped}$`);
}

function matchHighRisk(relPath, highRiskPaths) {
  const normalized = relPath.replace(/\\/g, '/');
  return highRiskPaths.some((pattern) => {
    try {
      return globToRegExp(pattern).test(normalized);
    } catch {
      return false;
    }
  });
}

function isTestPath(relPath) {
  return (
    relPath.includes('__tests__') ||
    relPath.includes('__mocks__') ||
    /\.(spec|test)\.[cm]?[jt]sx?$/.test(relPath)
  );
}

function isDocsOnlyChange(relPath) {
  return /\.md$/.test(relPath) || /^(audit-reports|governance\/(evidence|waivers)|\.agents\/logs)\//.test(relPath);
}

/**
 * Scan ADDED diff lines of one file for mechanically provable second owners.
 * Returns violation strings. Pure function — covered by scripts/__tests__.
 */
function scanAddedLines(relPath, addedLines) {
  const violations = [];
  if (addedLines.some(line => /(?:\/\/|\/\*)\s*(?:eslint-disable\b|jscpd:ignore|@knipignore\b)/i.test(line))) {
    violations.push('New inline suppression in ' + relPath);
  }
  if (isTestPath(relPath)) {
    if (addedLines.some(line => /^\s*(?:[xf](?:it|describe)|(?:test|it|describe)(?:\.describe)?\.(?:only|skip|fixme))\s*\(/.test(line))) {
      violations.push('Disabled or focused test in ' + relPath);
    }
    return violations;
  }
  const text = addedLines.join('\n');
  const inWeb = relPath.startsWith('apps/web/');
  const inUi = relPath.startsWith('packages/ui/');
  const inBrowser = inWeb || inUi || relPath.startsWith('apps/admin/');

  // 1. Second body scroll-lock writer (owner: Sheet/Radix RemoveScroll).
  if (inBrowser && /body\.style\.position/.test(text) && /fixed/.test(text)) {
    violations.push(`second scroll-lock writer in ${relPath} (owner: packages/ui/src/feedback/Sheet.tsx via Radix RemoveScroll)`);
  }
  // The app hooks consume geometry. Only the shared hook writes it.
  const viewportWriter = relPath === 'packages/ui/src/hooks/useVisualViewport.ts';
  const writesViewport = /(?:setProperty|removeProperty)\s*\(\s*['"`]--(?:keyboard-height|visual-viewport-(?:height|offset-top))['"`]|--(?:keyboard-height|visual-viewport-(?:height|offset-top))['"]?\s*:/.test(text);
  const secondOffset =
    text.includes('--keyboard-height') &&
    relPath !== 'packages/ui/src/feedback/Sheet.tsx' &&
    !viewportWriter;
  if (secondOffset || (writesViewport && !viewportWriter)) {
    violations.push(`second keyboard-height compensator in ${relPath} (owners: Sheet.tsx + useVisualViewport.ts)`);
  }
  // 3. Second auth-sheet owner (owner: AuthModalContext).
  if (/openSheet\(\s*['"]auth['"]|registerSheet\(\s*['"]auth['"]/.test(text) && relPath !== 'apps/web/src/context/AuthModalContext.tsx') {
    violations.push(`second auth-sheet owner in ${relPath} (owner: apps/web/src/context/AuthModalContext.tsx)`);
  }
  // 4. Second OTP/retry matcher (owner: lib/api/RequestPolicy.ts canonical matcher).
  if (inWeb && relPath !== 'apps/web/src/lib/api/RequestPolicy.ts' &&
      (text.includes('auth/send-otp') || /\b(?:function|const)\s+(?:isSendOtpRequest|isAuthMutationRequest|normalizeRequestPath)\b/.test(text))) {
    violations.push(`second OTP/retry matcher in ${relPath} (owner: apps/web/src/lib/api/RequestPolicy.ts)`);
  }
  // 5. Removed overlay API reintroduced.
  if (
    text.includes('overlayClassName') &&
    (relPath === 'packages/ui/src/feedback/Sheet.tsx' || relPath === 'apps/web/src/components/auth/AuthModal.tsx')
  ) {
    violations.push(`removed overlay API reintroduced in ${relPath} (deleted: overlayClassName masked bleed)`);
  }
  // 6. Fullscreen contract kill (destroys Sheet side=bottom keyboard contract).
  if (relPath === 'apps/web/src/components/auth/AuthModal.tsx' && /fixed inset-0/.test(text)) {
    violations.push('fullscreen override in AuthModal.tsx kills the Sheet side=bottom keyboard contract');
  }
  return violations;
}

function scanNewFilePath(relPath) {
  if (/(^|\/)sheetScrollLock\.(ts|tsx|js)$/.test(relPath)) {
    return `resurrected competing scroll-lock module ${relPath} (owner: Radix RemoveScroll via Sheet.tsx)`;
  }
  return null;
}

/**
 * Parse a `Declared Files:` list from scope evidence text. Returns array of
 * declared paths (may be empty when no declaration present). Pure function.
 */
function parseDeclaredScope(evidenceText) {
  const declared = [];
  const lines = String(evidenceText || '').split('\n');
  let inSection = false;
  for (const line of lines) {
    if (/declared files\s*:/i.test(line)) {
      inSection = true;
      const inline = line.split(/declared files\s*:/i)[1] || '';
      inline.split(',').map((s) => s.trim()).filter(Boolean).forEach((f) => declared.push(f));
      continue;
    }
    if (inSection) {
      const m = line.match(/^\s*[-*]\s+(\S+)/);
      if (m) {
        declared.push(m[1].replace(/[`"'.,;]+$/g, ''));
      } else if (line.trim() === '' || /^\s{0,3}#{1,6}\s/.test(line)) {
        if (/^\s{0,3}#{1,6}\s/.test(line)) inSection = false;
      } else if (/:\s*$/.test(line)) {
        inSection = false;
      }
    }
  }
  return declared;
}

function declaresPath(declared, relPath) {
  const normalized = relPath.replace(/\\/g, '/');
  return declared.some((d) => {
    const dd = String(d).replace(/\\/g, '/').replace(/^\.\//, '');
    return normalized === dd;
  });
}

function hasScopeEvidence(evidenceText) {
  const lines = String(evidenceText || '').replaceAll('**', '').split(/\r?\n/).map(line => line.trim().replace(/^[-*]\s+/, ''));
  const fields = ['High-Risk Touched', 'Ownership Evidence', 'Blast Radius', 'Regression Rows'].map(label =>
    lines.find(line => line.toLowerCase().startsWith(label.toLowerCase() + ':'))?.slice(label.length + 1).trim()
  );
  if (fields.some(value => !value || /^(?:n\/a|none|todo|tbd|placeholder|pass|skip)\b/i.test(value) ||
    (value.match(/[\p{L}\d]+/gu) || []).length < 2)) return false;
  const contract = lines.some(line => /^scope-contract\b/i.test(line));
  const checklist = ['phase 0 search executed', 'ssot & canonical ownership verified'].every(label =>
    lines.some(line => line.toLowerCase().startsWith('[x] ' + label)));
  return (contract || checklist) && new Set(fields.map(value => value.toLowerCase())).size === fields.length &&
    fields[3].split(/[,;]/).every(row =>
      /^\s*[\p{L}\d][^,;]*?\s+(?:PASS|SKIP\((?!todo\)|tbd\)|n\/a\))[^()]*[\p{L}\d]{3,}[^()]*\))\.?\s*$/iu.test(row));
}

function hasScopeOverride(evidenceText) {
  const t = String(evidenceText || '').toLowerCase();
  return t.includes('scope-override') && t.includes('why_this_owner') && t.includes('regression');
}

/**
 * Evaluate declared-vs-actual scope. Pure function — covered by scripts/__tests__.
 */
function evaluateScope({ changedFiles = [], newFiles, highRiskTouched, evidenceText }) {
  const errors = [];
  const warnings = [];
  if (hasScopeOverride(evidenceText)) {
    warnings.push('Scope override requests still require ownership evidence and declared files.');
  }
  if (highRiskTouched.length === 0) return { errors, warnings, note: 'no high-risk files touched' };
  if (!hasScopeEvidence(evidenceText)) {
    errors.push(
      `High-risk shared files touched without ownership/blast-radius evidence: ${highRiskTouched.join(', ')}. ` +
        `Add a SCOPE-CONTRACT trailer (request, declared files, high-risk touched, ownership evidence, blast radius, regression rows) to the PR body or branch commit messages.`
    );
    return { errors, warnings, note: 'evidence missing' };
  }
  const declared = parseDeclaredScope(evidenceText);
  if (declared.length === 0) return { errors: ['Missing declared files for high-risk change'], warnings };
  const actual = new Set([...changedFiles, ...highRiskTouched, ...newFiles]);
  const undeclared = [...actual].filter(file => !declaresPath(declared, file));
  if (undeclared.length > 0) {
    errors.push(`Actual diff exceeds declared scope. Undeclared files: ${undeclared.join(', ')}. Update the declared scope or revert.`);
  }
  return { errors, warnings, note: 'evaluated against declared scope' };
}

/**
 * Repeat-touch signal: same high-risk file changed in >=3 branch commits
 * without new root-cause evidence. Warning only — re-audit is workflow-level.
 */
function detectOscillation(fileTouchCounts) {
  const warnings = [];
  for (const [file, count] of Object.entries(fileTouchCounts)) {
    if (count >= 3) {
      warnings.push(
        `Repeat-touch signal: ${file} changed in ${count} branch commits. Return to Phase 7 / Phase 2b ownership and root-cause analysis before further edits (oscillation control).`
      );
    }
  }
  return warnings;
}

module.exports = { matchHighRisk, isDocsOnlyChange, scanAddedLines, scanNewFilePath, parseDeclaredScope, evaluateScope, detectOscillation, hasScopeEvidence, hasScopeOverride };
