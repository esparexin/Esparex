#!/usr/bin/env node
/**
 * verify-architecture.ts
 * ----------------------
 * Architecture verification orchestrator.
 *
 * Dynamically loads all check plugins from tooling/architecture/checks/,
 * runs them in parallel, computes a 100-point score using weights from
 * architecture-rules.yaml, and prints a colour-coded scorecard to stdout.
 *
 * Also writes a machine-readable exit summary to .tooling/check-summary.json
 * for CI/CD consumption.
 *
 * Usage (direct):
 *   npm run verify:architecture
 *   npm run verify:architecture -- --changed
 *
 * Or from the orchestrator (index.ts):
 *   import { runVerification } from './verify-architecture'
 */
import * as path from 'node:path';
import * as fs from 'node:fs';
import yaml from 'js-yaml';
import { ArchitectureCheck, ArchitectureRules, CheckContext, CheckResult, DomainInfo, ScoreSummary } from './types';
import { findDomains, getDomainManifestPath, pathExists } from './lib/filesystem';
import { REPO_ROOT, DOMAINS_PATH, ADAPTERS_PATH, RULES_PATH, CHECKS_DIR } from './lib/constants';
import { execSync } from 'node:child_process';
import { computeScore, buildSummary, writeExitSummary, printScorecard } from './architectureScorecard';

export { computeScore, buildSummary } from './architectureScorecard';
// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
export function loadRules(): ArchitectureRules {
    const raw = fs.readFileSync(RULES_PATH, 'utf-8');
    return yaml.load(raw) as ArchitectureRules;
}

export function discoverDomains(domainsPath: string): DomainInfo[] {
    return findDomains(domainsPath).map((p) => ({
        id: path.basename(p),
        path: p,
        hasManifest: pathExists(getDomainManifestPath(p)),
    }));
}

function getChangedFiles(repoRoot: string): string[] {
    try {
        const out = execSync('git diff --name-only HEAD', {
            cwd: repoRoot,
            encoding: 'utf-8',
        });
        return out.trim().split('\n').filter(Boolean);
    } catch {
        return [];
    }
}

// ---------------------------------------------------------------------------
// Dynamic check loader
// ---------------------------------------------------------------------------
async function loadChecks(): Promise<ArchitectureCheck[]> {
    if (!fs.existsSync(CHECKS_DIR)) return [];

    const files = fs
        .readdirSync(CHECKS_DIR)
        .filter((f) => f.endsWith('.ts') && !f.startsWith('_'));

    const checks: ArchitectureCheck[] = [];
    for (const file of files) {
        const absPath = path.join(CHECKS_DIR, file);
        // Use pathToFileURL so Windows absolute paths (C:\...) become valid file:// URLs
        const { pathToFileURL } = require('node:url');
        const mod = await import(pathToFileURL(absPath).href);
        const check: ArchitectureCheck = mod.default;
        if (check && typeof check.run === 'function') {
            checks.push(check);
        }
    }
    return checks;
}

// ---------------------------------------------------------------------------
// Public API (used by index.ts orchestrator)
// ---------------------------------------------------------------------------
export interface VerificationResult {
    checkResults: CheckResult[];
    score: number;
    summary: ScoreSummary;
    rules: ArchitectureRules;
    domains: DomainInfo[];
    context: CheckContext;
}

export async function runVerification(opts: {
    changed?: boolean;
    silent?: boolean;
} = {}): Promise<VerificationResult> {
    const rules = loadRules();
    const domains = discoverDomains(DOMAINS_PATH);
    const changed = opts.changed ? getChangedFiles(REPO_ROOT) : undefined;

    const context: CheckContext = {
        repoRoot: REPO_ROOT,
        domainsPath: DOMAINS_PATH,
        adaptersPath: ADAPTERS_PATH,
        rules,
        domains,
        changed,
    };

    const checks = await loadChecks();
    const checkResults = await Promise.all(checks.map((c) => c.run(context)));

    const score = computeScore(checkResults, rules);
    const summary = buildSummary(checkResults, rules);

    writeExitSummary(score, summary);

    if (!opts.silent) {
        printScorecard(checkResults, score, rules);
    }

    return { checkResults, score, summary, rules, domains, context };
}

// ---------------------------------------------------------------------------
// Entry point (when run directly)
// ---------------------------------------------------------------------------
if (require.main === module) {
    const args = process.argv.slice(2);
    const isChanged = args.includes('--changed');

    runVerification({ changed: isChanged })
        .then(({ score }) => {
            process.exit(score >= 90 ? 0 : 1);
        })
        .catch((err) => {
            console.error('Architecture verification failed:', err);
            process.exit(2);
        });
}
