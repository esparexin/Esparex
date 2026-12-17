const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const TREE_BASELINE_PATH = path.join(repoRoot, 'scripts', 'policy', 'design-token-baseline.json');
const { BANNED_PATTERNS, EXCLUDED_DIRS, isTargetFile, checkLine } = require('./design-token-rules');
// ─── Whole-tree mode (DECISION-GATE C-3) ────────────────────────────────────

function verifyZeroBaseline() {
    const baseline = JSON.parse(fs.readFileSync(TREE_BASELINE_PATH, 'utf8'));
    if (baseline?.totalViolations !== 0) {
        throw new Error('Design token baseline must remain locked at zero.');
    }
}

function walkTreeFiles(dir, out = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const abs = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (EXCLUDED_DIRS.includes(entry.name) || entry.name.startsWith('.')) continue;
            walkTreeFiles(abs, out);
        } else if (entry.isFile()) {
            const rel = path.relative(repoRoot, abs).replace(/\\/g, '/');
            if (isTargetFile(rel)) out.push({ abs, rel });
        }
    }
    return out;
}

function runTreeMode() {
    verifyZeroBaseline();
    const roots = ['apps', 'packages'].map((d) => path.join(repoRoot, d));
    const files = roots.flatMap((r) => walkTreeFiles(r));
    const violations = [];

    for (const { abs, rel } of files) {
        const content = fs.readFileSync(abs, 'utf-8');
        const lines = content.split('\n');
        lines.forEach((line, idx) => {
            const prevLine = idx > 0 ? lines[idx - 1] : '';
            const { suppressed, emptySuppression } = checkLine(line, prevLine);
            if (emptySuppression) {
                violations.push(`- ${rel}:${idx + 1} Missing design token exception reason`);
                return;
            }
            if (suppressed) return;
            for (const { pattern, name } of BANNED_PATTERNS) {
                const match = line.match(pattern);
                if (match) {
                    // GOV-GUARDS-001 parses lines starting with "- " for ratchet comparison.
                    violations.push(`- ${rel}:${idx + 1} [${name}] ${match[0]}`);
                    break;
                }
            }
        });
    }

    const total = violations.length;
    if (!files.length) throw new Error('No UI source files found for design token verification.');
    if (total > 0) {
        console.error(`Design Token Adoption Guard (--tree): ${total} violations exceed the zero baseline.`);
        violations.slice(0, 25).forEach(v => console.error(v));
        if (total > 25) console.error(`... and ${total - 25} more.`);
        process.exit(1);
    }
    console.log(`Design Token Adoption Guard (--tree): 0 violations across ${files.length} files. Baseline locked.`);
    process.exit(0);
}

module.exports = { runTreeMode };
