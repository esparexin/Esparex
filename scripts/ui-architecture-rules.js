const path = require("path");
// ─── Rules ────────────────────────────────────────────────────────────────────
const RULES = {
  NESTED_CONTAINER: {
    id: "nested-container",
    severity: "error",
    description: "Nested <Container> / <PageContainer> layout wrappers in same file",
  },
  PARALLEL_RESPONSIVE: {
    id: "parallel-responsive-dom",
    severity: "error",
    description: "Parallel responsive DOM subtrees (*:hidden + hidden *:*)",
  },
  VIEWPORT_COMPONENT_FORBIDDEN: {
    id: "viewport-component-forbidden",
    severity: "error",
    description: "Viewport-split component pair (e.g. WidgetDesktop.tsx + WidgetMobile.tsx in the same directory) — AGENTS.md mandates a single responsive component instance. Lone viewport affixes are warnings.",
  },
  WAIVER_SYNTAX: {
    id: "waiver-syntax",
    severity: "error",
    description: "ui-guard-ignore waiver missing mandatory justification (must include [Reason] or — Reason)",
  },
  MULTIPLE_H1: {
    id: "multiple-h1",
    severity: "error",
    description: "Multiple <h1> elements in same component",
  },
  HARDCODED_HEX: {
    id: "hardcoded-hex-color",
    severity: "error",
    description: "Hardcoded hex color in TSX (use design tokens or CSS variables)",
  },
  RAW_MODAL_OVERLAY: {
    id: "raw-modal-overlay",
    severity: "error",
    description: "Raw unportalled modal dialog overlay (must use @esparex/ui Dialog/Sheet/Drawer or Radix Portal)",
  },
  NATIVE_BUTTON: {
    id: "native-button",
    severity: "warning",
    description: "Native <button> element — consider <Button> from @esparex/ui",
  },
  NATIVE_INPUT: {
    id: "native-input",
    severity: "warning",
    description: "Native <input>/<select>/<textarea> — consume Input/Select/Textarea from @esparex/ui (SSOT)",
  },
  JS_VIEWPORT_BRANCH: {
    id: "js-viewport-branch",
    severity: "warning",
    description: "JS viewport branching (useIsMobile/window.innerWidth) for layout — use single-instance CSS breakpoints",
  },
  RAW_LOCALE_FORMAT: {
    id: "raw-locale-format",
    severity: "error",
    description: "Raw toLocaleDateString/toLocaleString — use formatAppDate/formatPrice (@esparex/shared) per §20.3",
  },
  RAW_FETCH_UI: {
    id: "raw-fetch-ui",
    severity: "warning",
    description: "Raw fetch() in UI layer — consolidate through apiClient except documented SSR/S3 exceptions",
  },
  INLINE_COLOR_STYLE: {
    id: "inline-color-style",
    severity: "warning",
    description: "Inline style with color value — prefer design tokens",
  },
  LUCIDE_DIRECT_IMPORT: {
    id: "lucide-direct-import",
    severity: "warning",
    description: "Direct import from 'lucide-react' in apps/web. Import from @esparex/ui instead.",
  },
  RAW_INLINE_SVG: {
    id: "raw-inline-svg",
    severity: "warning",
    description: "Inline <svg> element — must use canonical icons exported from @esparex/ui",
  },
  STICKY_Z_HOST: {
    id: "sticky-z-host",
    severity: "error",
    description:
      "Sticky strip with explicit zIndex — status stacking host is owned exclusively by StatusBannerHost.tsx",
  },
};

// ─── Viewport affix detector (DECISION-GATE C-6) ─────────────────────────────
// General affix detector replacing the narrow Desktop|Mobile + Table|Card|...
// regex. Detects viewport-denoting affixes as PascalCase/camelCase segments in
// component file basenames (e.g. OrderTabletCard, WidgetDesktop, HelpPhone).
// A lone affix is a *candidate* (warning); a complementary affix PAIR in the
// same directory (WidgetDesktop + WidgetMobile, or WidgetMobile + Widget) is
// the true single-instance violation (error).
const VIEWPORT_AFFIXES = ['Desktop', 'Mobile', 'Tablet', 'Phone', 'Handset', 'Portrait', 'Landscape'];
const VIEWPORT_AFFIX_RE = new RegExp('(?:^|[^A-Z])(' + VIEWPORT_AFFIXES.join('|') + ')(?=[A-Z0-9]|\\.|$)');

function detectViewportAffix(baseName) {
  const m = baseName.match(VIEWPORT_AFFIX_RE);
  return m ? m[1] : null;
}

function stripViewportAffix(baseName, affix) {
  const idx = baseName.indexOf(affix);
  if (idx === -1) return baseName;
  return (baseName.slice(0, idx) + baseName.slice(idx + affix.length)).replace(/[_.-]{2,}/g, '_');
}

/**
 * Pair detection: given absolute file paths, returns the subset that form a
 * viewport-split pair — same directory, same stem after affix stripping, and
 * complementary affixes (A vs B, or affixed vs bare).
 */
function detectViewportPairs(files) {
  const byDir = new Map();
  for (const f of files) {
    const dir = path.dirname(f);
    const base = path.basename(f).replace(/\.(tsx|jsx)$/, '');
    if (f.includes('apps/mobile')) continue;
    const affix = detectViewportAffix(base);
    if (!byDir.has(dir)) byDir.set(dir, []);
    byDir.get(dir).push({ file: f, base, affix, stem: affix ? stripViewportAffix(base, affix) : base });
  }
  const paired = new Set();
  for (const entries of byDir.values()) {
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const a = entries[i], b = entries[j];
        if (a.stem !== b.stem) continue;
        if (!a.affix && !b.affix) continue;
        if (a.affix && b.affix && a.affix === b.affix) continue;
        paired.add(a.file);
        paired.add(b.file);
      }
    }
  }
  return paired;
}


// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Returns true when the current line OR the immediately preceding line
 * contains a ui-guard-ignore annotation for the given ruleId.
 * Supports JSX block comments and JS line comments placed on the line above
 * the element being suppressed.
 */
function isIgnored(line, ruleId, prevLine = "") {
  return (
    line.includes(`ui-guard-ignore: ${ruleId}`) ||
    prevLine.includes(`ui-guard-ignore: ${ruleId}`)
  );
}

module.exports = { RULES, isIgnored, detectViewportAffix, detectViewportPairs, VIEWPORT_AFFIXES };
