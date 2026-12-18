const fs = require("fs");
const path = require("path");
const { RULES, isIgnored, detectViewportAffix } = require('./ui-architecture-rules');
const { checkControls } = require('./ui-control-rules');
function auditFile(filePath) {
  const src = fs.readFileSync(filePath, "utf-8");
  const lines = src.split("\n");
  const relPath = path.relative(path.resolve(__dirname, ".."), filePath);

  const violations = [];

  const report = (rule, lineNo, lineContent) => {
    if (isIgnored(lineContent, rule.id)) return;
    violations.push({ rule, file: relPath, line: lineNo + 1, content: lineContent.trim() });
  };

  // ── Rule: Multiple h1 elements ─────────────────────────────────────────────
  const h1Lines = lines.reduce((acc, l, i) => {
    const prevLine = i > 0 ? lines[i - 1] : "";
    if (/<h1[\s>]/.test(l) && !isIgnored(l, RULES.MULTIPLE_H1.id, prevLine)) acc.push(i + 1);
    return acc;
  }, []);
  if (h1Lines.length > 1) {
    violations.push({
      rule: RULES.MULTIPLE_H1,
      file: relPath,
      line: h1Lines[1],
      content: `${h1Lines.length} <h1> elements found (lines: ${h1Lines.join(", ")})`,
    });
  }

  // ── Rule: Nested Container elements ────────────────────────────────────────
  const containerMatches = lines
    .map((l, i) => ({ l, i }))
    .filter(({ l }) => /<(Container|PageContainer)[\s/>]/.test(l));
  if (containerMatches.length > 1) {
    const notIgnored = containerMatches.filter(({ l, i }) => {
      const prevLine = i > 0 ? lines[i - 1] : "";
      return !isIgnored(l, RULES.NESTED_CONTAINER.id, prevLine);
    });
    if (notIgnored.length > 1) {
      violations.push({
        rule: RULES.NESTED_CONTAINER,
        file: relPath,
        line: notIgnored[1].i + 1,
        content: `${notIgnored.length} Container/PageContainer occurrences in file — potential nesting`,
      });
    }
  }

  // ── Rule: Parallel responsive DOM subtrees ─────────────────────────────────
  const patternHit = (idx, re) => {
    const line = lines[idx];
    const prevLine = idx > 0 ? lines[idx - 1] : "";
    return re.test(line) && !isIgnored(line, RULES.PARALLEL_RESPONSIVE.id, prevLine);
  };
  const isFileLevelParallelIgnored = lines.some((l) => l.includes(`ui-guard-ignore: ${RULES.PARALLEL_RESPONSIVE.id}`));
  if (!isFileLevelParallelIgnored) {
    const CANONICAL_BREAKPOINTS = ["sm", "md", "lg", "xl", "2xl"];
    for (const bp of CANONICAL_BREAKPOINTS) {
      const hasBpHidden = lines.some((_, idx) => patternHit(idx, new RegExp(`className=["'][^"']*\\b${bp}:hidden(?![-\\w])`)));
      const hasHiddenBp = lines.some((_, idx) => patternHit(idx, new RegExp(`className=["'][^"']*\\b(?:hidden\\s+${bp}:(?:block|flex|grid|table)|${bp}:(?:block|flex|grid|table)\\s+hidden)(?![-\\w])`)));
      if (hasBpHidden && hasHiddenBp) {
        violations.push({
          rule: RULES.PARALLEL_RESPONSIVE,
          file: relPath,
          line: 0,
          content: `Both '${bp}:hidden' and 'hidden ${bp}:*' classes present — likely parallel DOM duplication`,
        });
        break;
      }
    }
  }

  // ── Rule: Waiver Syntax Validation ─────────────────────────────────────────
  lines.forEach((l, i) => {
    if (l.includes("ui-guard-ignore:")) {
      const match = l.match(/ui-guard-ignore:\s*([a-z0-9-]+)(?:\s+(.+?))?(?:\s*\*\/|\s*-->|\s*$)/i);
      let justification = (match && match[2]) ? match[2].trim() : "";
      justification = justification.replace(/[\]}]+$/, "").replace(/^[[{]+/, "").trim();
      if (!justification || justification.length < 8) {
        violations.push({
          rule: RULES.WAIVER_SYNTAX,
          file: relPath,
          line: i + 1,
          content: `ui-guard-ignore waiver missing mandatory justification (min 8 chars): /* ui-guard-ignore: <rule-id> [<Justification>] */`,
        });
      }
    }
  });

  // ── Rule: Viewport-split component file naming (DECISION-GATE C-6) ─────────
  // General affix detector (see VIEWPORT_AFFIXES above). auditFile records the
  // violation at error severity; run() demotes lone affixes (no pair in the
  // same directory) to warnings, keeping pairs as blocking errors.
  const baseName = path.basename(filePath);
  const stemName = baseName.replace(/\.(tsx|jsx)$/, '');
  const viewportAffix = detectViewportAffix(stemName);
  if (viewportAffix && !filePath.includes("apps/mobile")) {
    const isIgnoredFile = lines.some((l) => l.includes(`ui-guard-ignore: ${RULES.VIEWPORT_COMPONENT_FORBIDDEN.id}`));
    if (!isIgnoredFile) {
      violations.push({
        rule: RULES.VIEWPORT_COMPONENT_FORBIDDEN,
        file: relPath,
        line: 1,
        content: `File name '${baseName}' carries viewport affix '${viewportAffix}' — a viewport-split pair in the same directory violates the single-instance responsive rule (AGENTS.md).`,
      });
    }
  }

  // ── Rule: Hardcoded hex colors in TSX ─────────────────────────────────────
  const HEX_PATTERN = /(?:color|background|border(?:-color)?|fill|stroke)\s*[:=]\s*["']?#[0-9a-fA-F]{3,8}\b/;
  lines.forEach((l, i) => {
    const prevLine = i > 0 ? lines[i - 1] : "";
    if (HEX_PATTERN.test(l) && !isIgnored(l, RULES.HARDCODED_HEX.id, prevLine)) {
      // Skip design-token files themselves
      if (!filePath.includes("tokens") && !filePath.includes("colors")) {
        report(RULES.HARDCODED_HEX, i, l);
      }
    }
  });

  // ── Rule: Raw unportalled modal overlays ─────────────────────────────────
  // Catches both role=dialog divs AND fixed inset-0 + bg-black overlays
  // without a portal/dialog import (admin modals bypassed the old check).
  const hasPortalOrDialogImport =
    /DialogPortal|DialogContent|DialogOverlay|createPortal/.test(src) ||
    /from\s+["']@radix-ui\/react-dialog["']/.test(src);

  if (!hasPortalOrDialogImport) {
    const RAW_MODAL_PATTERN = /<div[^>]*\brole=["'](?:dialog|alertdialog)["']/;
    lines.forEach((l, i) => {
      const prevLine = i > 0 ? lines[i - 1] : "";
      if (RAW_MODAL_PATTERN.test(l) && !isIgnored(l, RULES.RAW_MODAL_OVERLAY.id, prevLine)) {
        report(RULES.RAW_MODAL_OVERLAY, i, l);
      }
    });
    const hasFixedOverlay = lines.some((l) => /fixed\s+inset-0/.test(l) && !/lg:hidden/.test(l));
    const hasDarkScrim = lines.some((l) => /bg-black\//.test(l));
    if (hasFixedOverlay && hasDarkScrim) {
      const idx = lines.findIndex((l) => /fixed\s+inset-0/.test(l) && !/lg:hidden/.test(l));
      const prevLine = idx > 0 ? lines[idx - 1] : "";
      if (!isIgnored(lines[idx], RULES.RAW_MODAL_OVERLAY.id, prevLine)) {
        report(RULES.RAW_MODAL_OVERLAY, idx, lines[idx]);
      }
    }
  }

  checkControls({ filePath, relPath, lines, report });
  return violations;
}

module.exports = { auditFile };
