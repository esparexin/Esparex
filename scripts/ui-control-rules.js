const path = require("path");
const { RULES, isIgnored } = require('./ui-architecture-rules');
function checkControls({ filePath, relPath, lines, report }) {
  // ── Warning: Native <button> elements ─────────────────────────────────────
  // Canonical @esparex/ui primitives themselves are exempt (they ARE the SSOT).
  const isCanonicalUiOwner = filePath.includes(`${path.sep}packages${path.sep}ui${path.sep}src`) || filePath.includes("packages/ui/src");
  const NATIVE_BUTTON_PATTERN = /^\s*<button\b(?!.*ui-guard-ignore)/;
  lines.forEach((l, i) => {
    if (isCanonicalUiOwner) return;
    const prevLine = i > 0 ? lines[i - 1] : "";
    if (NATIVE_BUTTON_PATTERN.test(l) && !isIgnored(l, RULES.NATIVE_BUTTON.id, prevLine)) {
      report(RULES.NATIVE_BUTTON, i, l);
    }
  });

  // ── Warning: Native <input>/<select>/<textarea> (SSOT primitives) ─────────
  const NATIVE_FIELD_PATTERN = /^\s*<(input|select|textarea)\b/;
  lines.forEach((l, i) => {
    if (isCanonicalUiOwner) return;
    const prevLine = i > 0 ? lines[i - 1] : "";
    if (NATIVE_FIELD_PATTERN.test(l) && !isIgnored(l, RULES.NATIVE_INPUT.id, prevLine)) {
      if (/type=["']hidden["']/.test(l)) return;
      report(RULES.NATIVE_INPUT, i, l);
    }
  });

  // ── Warning: JS viewport branching for layout ────────────────────────────
  // A `responsive-exception:` comment on the same/previous line documents a
  // permitted dynamic-behavior use (sheet routing, ad density, autofocus,
  // canvas measurement) and suppresses this warning for that line.
  lines.forEach((l, i) => {
    const prevLine = i > 0 ? lines[i - 1] : "";
    if (/responsive-exception:/.test(l) || /responsive-exception:/.test(prevLine)) return;
    if ((/useIsMobile|useIsMobileDevice/.test(l) || /window\.innerWidth/.test(l)) && !isIgnored(l, RULES.JS_VIEWPORT_BRANCH.id, prevLine)) {
      report(RULES.JS_VIEWPORT_BRANCH, i, l);
    }
  });

  // ── Warning: Raw locale formatting (§20.3) ────────────────────────────────
  lines.forEach((l, i) => {
    const prevLine = i > 0 ? lines[i - 1] : "";
    if (/\.toLocale(DateString|String)\(/.test(l) && !isIgnored(l, RULES.RAW_LOCALE_FORMAT.id, prevLine)) {
      report(RULES.RAW_LOCALE_FORMAT, i, l);
    }
  });

  // ── Warning: Raw fetch() in UI layer ─────────────────────────────────────
  const isUiLayer = /apps\/(web|admin)\/src\/(components|context|hooks)/.test(filePath);
  if (isUiLayer) {
    lines.forEach((l, i) => {
      const prevLine = i > 0 ? lines[i - 1] : "";
      if (/(^|[^a-zA-Z])fetch\(/.test(l) && !/refetch\(/.test(l) && !isIgnored(l, RULES.RAW_FETCH_UI.id, prevLine)) {
        report(RULES.RAW_FETCH_UI, i, l);
      }
    });
  }

  // ── Warning: Inline style with color ─────────────────────────────────────
  const INLINE_COLOR_PATTERN = /style=\{[^}]*(?:color|background)[^}]*#[0-9a-fA-F]{3,6}/;
  lines.forEach((l, i) => {
    const prevLine = i > 0 ? lines[i - 1] : "";
    if (INLINE_COLOR_PATTERN.test(l) && !isIgnored(l, RULES.INLINE_COLOR_STYLE.id, prevLine)) {
      report(RULES.INLINE_COLOR_STYLE, i, l);
    }
  });

  // ── Warning: Direct lucide-react import ───────────────────────────────────
  lines.forEach((l, i) => {
    if (isCanonicalUiOwner) return;
    const prevLine = i > 0 ? lines[i - 1] : "";
    if (/from\s+["']lucide-react["']/.test(l) && !isIgnored(l, RULES.LUCIDE_DIRECT_IMPORT.id, prevLine)) {
      report(RULES.LUCIDE_DIRECT_IMPORT, i, l);
    }
  });

  // ── Warning: Inline <svg> element ─────────────────────────────────────────
  lines.forEach((l, i) => {
    if (isCanonicalUiOwner) return;
    const prevLine = i > 0 ? lines[i - 1] : "";
    if (/<svg[\s>]/.test(l) && !isIgnored(l, RULES.RAW_INLINE_SVG.id, prevLine)) {
      report(RULES.RAW_INLINE_SVG, i, l);
    }
  });

  // ── Error: Sticky strip with explicit inline zIndex outside status host ───
  // Single stacking-owner invariant: only StatusBannerHost.tsx may combine a
  // `sticky top-0` strip with an explicit inline zIndex (Z_INDEX.statusBanner).
  // This prevents the former dual-banner stacking (two sticky hosts at
  // z 9999/10000 painting above dialog/sheet backdrops) from reappearing.
  const isStatusBannerHost = relPath.replace(/\\/g, "/").endsWith("common/StatusBannerHost.tsx");
  if (!isStatusBannerHost) {
    const stickyIdx = lines.findIndex((l) => l.includes("sticky top-0"));
    const hasInlineZIndex = lines.some((l) => /style=\{\{[^}]*zIndex/.test(l));
    if (stickyIdx !== -1 && hasInlineZIndex) {
      const prevLine = stickyIdx > 0 ? lines[stickyIdx - 1] : "";
      if (!isIgnored(lines[stickyIdx], RULES.STICKY_Z_HOST.id, prevLine)) {
        report(RULES.STICKY_Z_HOST, stickyIdx, lines[stickyIdx]);
      }
    }
  }

}

module.exports = { checkControls };
