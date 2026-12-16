
const BANNED_PATTERNS = [
    {
        pattern: /\b(text|bg|border|ring|shadow|divide|from|via|to)-(slate|gray|zinc|neutral|stone)-\d{2,3}\b/,
        name: 'Raw neutral palette',
        remediation: 'Use semantic tokens: text-foreground, text-foreground-secondary, text-foreground-subtle, bg-muted, border-border',
    },
    {
        pattern: /\btext-(xs|sm|base|lg)\b/,
        name: 'Raw Tailwind type scale',
        remediation: 'Use SSOT tokens: text-tiny(11px), text-caption(12px), text-small(13px), text-body(14px), text-body-lg(16px), text-h4(18px)',
    },
    {
        pattern: /\b(text|bg|border|ring|divide|from|via|to)-(blue|amber|emerald|red|green|yellow|orange|purple|pink|indigo|teal|cyan|lime|fuchsia|rose|sky|violet)-\d{2,3}\/?\d*?\b/,
        name: 'Raw chromatic palette',
        remediation: 'Use semantic tokens: bg-primary/text-primary/border-border/bg-card/text-foreground/bg-muted/text-destructive (AGENTS.md §21 Zero Raw Palette)',
    },
    {
        pattern: /\bstyle=\{\{/,
        name: 'Inline style block',
        remediation: 'Use Tailwind utility classes or design tokens. Exception: dynamic canvas/animation values — add design-token-ignore comment.',
    },
    {
        pattern: /\b(shadow-2xs|shadow-xs|rounded-xs|outline-hidden)\b/,
        name: 'Tailwind v4-only class (project uses v3)',
        remediation: 'Use v3 equivalents: shadow-xs→shadow-sm, shadow-2xs→shadow-sm, rounded-xs→rounded-sm, outline-hidden→outline-none. See ROOT-CAUSE-AUDIT for the v4-on-v3 incident.',
    },
    {
        pattern: /\b(h|w|min-h|min-w|size)-(\d+\.5)\b/,
        name: 'Fractional spacing (v4-only, project uses v3)',
        remediation: 'Use arbitrary values: h-4.5→h-[18px] (4.5*4px). Fractional spacing is v4-only.',
    },
];

const SUPPRESSION_PATTERN = /design-token-ignore(?::\s*(.+))?/;

// ─── File targeting ──────────────────────────────────────────────────────────

const TARGET_EXTENSIONS = ['.tsx', '.ts', '.jsx', '.js'];
const EXCLUDED_DIRS = ['node_modules', '.next', 'dist', 'build', 'coverage', '.expo', 'scripts', 'tooling'];
const EXCLUDED_FILE_PATTERNS = [/\.spec\.[tj]sx?$/, /\.test\.[tj]sx?$/, /\.d\.ts$/];

function isTargetFile(filePath) {
    if (EXCLUDED_FILE_PATTERNS.some(p => p.test(filePath))) return false;
    if (!TARGET_EXTENSIONS.some(ext => filePath.endsWith(ext))) return false;
    // Only scan UI-layer source directories
    const uiDirs = ['apps/', 'packages/'];
    if (!uiDirs.some(d => filePath.startsWith(d))) return false;
    if (EXCLUDED_DIRS.some(d => filePath.includes(`/${d}/`) || filePath.startsWith(`${d}/`))) return false;
    return true;
}

// ─── Git diff analysis ───────────────────────────────────────────────────────


function checkLine(line, prevLine) {
    // Check for suppression on this line or previous line
    if (SUPPRESSION_PATTERN.test(line) || SUPPRESSION_PATTERN.test(prevLine || '')) {
        const match = (line.match(SUPPRESSION_PATTERN) || (prevLine || '').match(SUPPRESSION_PATTERN));
        if (match) {
            const reason = (match[1] || '').trim();
            if (!reason) {
                return { suppressed: false, emptySuppression: true };
            }
            return { suppressed: true };
        }
    }
    return { suppressed: false };
}

module.exports = { BANNED_PATTERNS, EXCLUDED_DIRS, isTargetFile, checkLine };
