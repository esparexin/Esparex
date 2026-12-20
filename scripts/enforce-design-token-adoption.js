#!/usr/bin/env node
/**
 * Design Token Adoption Guard
 *
 * PURPOSE: Enforce that NEW code (changed files in this PR/commit) does not
 * introduce raw Tailwind palette classes or inline styles that bypass the
 * semantic design token contract.
 *
 * MODE: Ratchet — does NOT fail on legacy files. Only fails when NEW violations
 * are introduced in the current diff vs origin/main.
 *
 * CATCHES (in new/modified lines only):
 *   - text-slate-*, bg-slate-*, border-slate-*  (raw palette → use foreground tokens)
 *   - text-xs, text-sm, text-base, text-lg      (Tailwind scale → use text-caption/body/etc.)
 *   - style={{ ... }}                            (inline styles → use Tailwind tokens)
 *   - text-gray-*, text-zinc-*, text-neutral-*  (other raw neutral palettes)
 *
 * SUPPRESSION: Add `// design-token-ignore: <reason>` on the same or previous line
 * for legitimate exceptions (canvas calculations, dynamic values, third-party overrides).
 */

'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const isStagedMode = process.argv.includes('--staged');
// GOV-GUARDS-001 also checks the entire UI tree against the locked zero baseline.
const isTreeMode = process.argv.includes('--tree');
const { BANNED_PATTERNS, isTargetFile, checkLine } = require('./design-token-rules');
const { runTreeMode } = require('./design-token-tree');
if (isTreeMode) runTreeMode();

const { resolveMergeBase } = require('./git/esparex/diff-scope');
const range = isStagedMode ? '--cached' : resolveMergeBase(repoRoot) + '...HEAD';
function diff(...args) {
    return execFileSync('git', ['diff', range, ...args], { cwd: repoRoot, encoding: 'utf8' });
}

function getNewLines(filePath) {
    return diff('-U0', '--', filePath).split('\n')
        .filter(line => line.startsWith('+') && !line.startsWith('+++'))
        .map(line => line.slice(1));
}

const changedFiles = diff('--name-only', '--diff-filter=ACMR').split('\n').filter(Boolean).filter(isTargetFile);

if (changedFiles.length === 0) {
    console.log('ℹ️  Design Token Adoption Guard: No matching TypeScript/TSX files in diff. (Pass)');
    process.exit(0);
}

const violations = [];
const emptySuppressions = [];

for (const relFile of changedFiles) {
    const absFile = path.join(repoRoot, relFile);
    if (!fs.existsSync(absFile)) continue;

    const newLines = getNewLines(relFile);
    if (newLines.length === 0) continue;

    newLines.forEach((line, idx) => {
        const prevLine = idx > 0 ? newLines[idx - 1] : '';
        const { suppressed, emptySuppression } = checkLine(line, prevLine);

        if (emptySuppression) {
            emptySuppressions.push({ file: relFile, line: line.trim() });
            return;
        }
        if (suppressed) return;

        for (const { pattern, name, remediation } of BANNED_PATTERNS) {
            const match = line.match(pattern);
            if (match) {
                violations.push({
                    file: relFile,
                    code: line.trim(),
                    match: match[0],
                    name,
                    remediation,
                });
            }
        }
    });
}

// ─── Report ──────────────────────────────────────────────────────────────────

let hasErrors = false;

if (emptySuppressions.length > 0) {
    hasErrors = true;
    console.error('\n❌ Design Token Adoption Guard: Empty suppression comments detected!');
    console.error('   Format: // design-token-ignore: <documented reason>\n');
    emptySuppressions.forEach(v => {
        console.error(`   ${v.file}`);
        console.error(`   Code: ${v.code}\n`);
    });
}

if (violations.length > 0) {
    hasErrors = true;
    console.error('\n❌ Design Token Adoption Guard: Raw palette / inline style violations in new code!\n');

    const byType = {};
    violations.forEach(v => {
        if (!byType[v.name]) byType[v.name] = [];
        byType[v.name].push(v);
    });

    for (const [type, items] of Object.entries(byType)) {
        console.error(`  ── ${type} (${items.length} violation${items.length > 1 ? 's' : ''}) ──`);
        console.error(`  Remediation: ${items[0].remediation}\n`);
        items.slice(0, 10).forEach(v => {
            console.error(`  ${v.file}`);
            console.error(`    Found: \`${v.match}\``);
            console.error(`    Line:  ${v.code}\n`);
        });
        if (items.length > 10) {
            console.error(`  ... and ${items.length - 10} more violations in this category.\n`);
        }
    }

    console.error('─────────────────────────────────────────────────────');
    console.error('Semantic token reference:');
    console.error('  Colors:     text-foreground | text-foreground-secondary | text-foreground-subtle');
    console.error('              bg-muted | bg-surface | border-border | text-primary');
    console.error('  Typography: text-tiny | text-caption | text-small | text-body | text-body-lg');
    console.error('              text-h4 | text-h3 | text-h2 | text-h1 | text-display');
    console.error('─────────────────────────────────────────────────────\n');
}

if (hasErrors) {
    process.exit(1);
} else {
    const fileCount = changedFiles.length;
    console.log(`✅ Design Token Adoption Guard: ${fileCount} file(s) audited — 0 new raw palette or inline style violations.`);
    process.exit(0);
}
