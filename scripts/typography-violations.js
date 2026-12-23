const fs = require("fs");
const path = require("path");

const repoRoot = path.resolve(__dirname, "..");
const ARBITRARY_FONT_SIZE_PATTERN = /\btext-\[\d+(?:\.\d+)?(?:px|rem|em)\]/g;
const ARBITRARY_FONT_WEIGHT_PATTERN = /\bfont-\[\d+\]/g;
const SUPPRESSION_PATTERN = /typography-ssot-ignore(?::\s*(.+))?/;

/**
 * Banned tokens: retired or non-canonical typography utilities that must
 * never reappear in source code after the typography SSOT remediation.
 *
 * text-2xs  — 10px legacy scale, retired in favour of text-tiny (11px)
 * --text-h5 — non-canonical CSS variable removed from design-token emit
 * --text-h6 — non-canonical CSS variable removed from design-token emit
 */
// CSS, React styles and NativeWind share the same typography owner.
const LOCAL_TYPE = /\b(?:font-size|font-weight|line-height|letter-spacing|fontSize|fontWeight|lineHeight|letterSpacing)\s*:\s*["']?-?(?:\d|\.\d)|\bfontFamily\s*:\s*["'`]|(?:^|[;{\s])font-family\s*:\s*(?!\s|inherit|var\()|\b(?:tracking|leading)-\[-?[\d.]|\btext-body-sm\b|@font-face|next\/font\/google/;

const BANNED_TOKEN_PATTERNS = [
    {
        pattern: /\btext-2xs\b/,
        token: "text-2xs",
        remedy: "Use text-tiny (11px) — the smallest canonical SSOT token.",
    },
    {
        pattern: /var\(--text-h5\)/,
        token: "var(--text-h5)",
        remedy: "Use var(--text-body-lg) — --text-h5 was removed from the design-token emit.",
    },
    {
        pattern: /var\(--text-h6\)/,
        token: "var(--text-h6)",
        remedy: "Use var(--text-body) — --text-h6 was removed from the design-token emit.",
    },
];

let bannedViolations = [];
let sizeViolations = [];
let weightViolations = [];
let emptySuppressions = [];
let inputZoomViolations = [];
let rawScaleViolations = [];
let rawWeightViolations = [];
let responsiveJumpViolations = [];

const checkLineForSuppression = (lines, lineIndex) => {
    // Check current line and preceding line for suppression comment
    const currentLine = lines[lineIndex] || "";
    const prevLine = lineIndex > 0 ? lines[lineIndex - 1] : "";

    const matchCurrent = currentLine.match(SUPPRESSION_PATTERN);
    const matchPrev = prevLine.match(SUPPRESSION_PATTERN);

    const match = matchCurrent || matchPrev;
    if (!match) return { suppressed: false };

    const reason = (match[1] || "").trim();
    if (!reason) {
        return { suppressed: false, emptySuppression: true };
    }

    return { suppressed: true, reason };
};

const walkDir = (dir) => {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (["node_modules", ".next", "dist", "coverage", "build"].includes(entry.name)) continue;
            walkDir(fullPath);
        } else if (entry.isFile() && (fullPath.endsWith(".ts") || fullPath.endsWith(".tsx") || fullPath.endsWith(".js") || fullPath.endsWith(".jsx") || fullPath.endsWith(".css"))) {
            const content = fs.readFileSync(fullPath, "utf-8");
            const lines = content.split("\n");

            lines.forEach((line, index) => {
                const relPath = path.relative(repoRoot, fullPath);

                if (!relPath.includes("__tests__") && !/^\s*(?:\/\/|\/\*|\*)/.test(line)) {
                    const localLoader = line.includes("next/font/local") && relPath !== "packages/ui/src/primaryFont.ts";
                    const localType = LOCAL_TYPE.exec(line);
                    if (localType || localLoader) {
                        bannedViolations.push({
                            file: relPath, line: index + 1, token: localType?.[0] ?? "next/font/local",
                            remedy: "Use @esparex/design-tokens and the shared UI font loader.",
                            code: line.trim(),
                        });
                    }
                }

                // Check for explicitly banned (retired) typography tokens — no suppressions allowed.
                for (const { pattern, token, remedy } of BANNED_TOKEN_PATTERNS) {
                    if (pattern.test(line)) {
                        bannedViolations.push({
                            file: relPath,
                            line: index + 1,
                            token,
                            remedy,
                            code: line.trim(),
                        });
                    }
                }

                const sizeMatches = line.match(ARBITRARY_FONT_SIZE_PATTERN);
                const weightMatches = line.match(ARBITRARY_FONT_WEIGHT_PATTERN);

                if (sizeMatches || weightMatches) {
                    const suppression = checkLineForSuppression(lines, index);

                    if (suppression.emptySuppression) {
                        emptySuppressions.push({
                            file: relPath,
                            line: index + 1,
                            code: line.trim(),
                        });
                    } else if (!suppression.suppressed) {
                        if (sizeMatches) {
                            sizeViolations.push({
                                file: relPath,
                                line: index + 1,
                                matches: sizeMatches,
                                code: line.trim(),
                            });
                        }
                        if (weightMatches) {
                            weightViolations.push({
                                file: relPath,
                                line: index + 1,
                                matches: weightMatches,
                                code: line.trim(),
                            });
                        }
                    }
                }

                // Check the raw scale and weights across all five UI workspaces.
                if (!relPath.includes("__tests__")) {
                    if (!line.trim().startsWith("//") && !line.trim().startsWith("*")) {
                        const cleanedLine = line
                            .replace(/\btext-body-lg\b/g, "")
                            .replace(/placeholder:text-\w+/g, "");
                        const rawScaleMatch = cleanedLine.match(/\btext-(xs|sm|base|lg|xl|2xl|3xl|4xl)\b/);
                        if (rawScaleMatch) {
                            rawScaleViolations.push({
                                file: relPath,
                                line: index + 1,
                                token: rawScaleMatch[0],
                                remedy: "Use canonical SSOT tokens: text-tiny, text-caption, text-small, text-body, text-body-lg, text-h4, text-h3, text-h2, text-h1, text-display.",
                                code: line.trim(),
                            });
                        }

                        const nonSsotWeightMatch = line.match(/\bfont-(thin|extralight|light|black|extrabold)\b/);
                        if (nonSsotWeightMatch) {
                            rawWeightViolations.push({
                                file: relPath,
                                line: index + 1,
                                token: nonSsotWeightMatch[0],
                                remedy: "Use canonical SSOT font weights: font-normal (400), font-medium (500), font-semibold (600), font-bold (700).",
                                code: line.trim(),
                            });
                        }

                        if (relPath.startsWith("apps/") && /\btext-caption\s+(sm|md):text-body\b/.test(line)) {
                            responsiveJumpViolations.push({
                                file: relPath,
                                line: index + 1,
                                token: "text-caption sm/md:text-body",
                                remedy: "Eliminate responsive typography jumps. Use single canonical token across all viewports.",
                                code: line.trim(),
                            });
                        }
                    }
                }
            });

            // Mobile Input Zoom Safety Gate (WCAG 2.2 AA / iOS Safari auto-zoom prevention)
            // Inputs in user-facing applications (apps/web, apps/admin, apps/mobile, packages/ui, packages/mobile-ui)
            // must render >= 16px (1rem / text-body-lg) on mobile viewports (< md:)
            const relPath = path.relative(repoRoot, fullPath);
            const inputTagRegex = /<(?:input|textarea|select|Input|Textarea|ControlledInput|ControlledTextarea|SelectTrigger)\b[^>]*className=(?:\{cn\(|["`])([^"`}>]+)[^>]*>/gs;
            let inputMatch;
            while ((inputMatch = inputTagRegex.exec(content)) !== null) {
                    const classStr = inputMatch[1];
                    const sub16pxRegex = /\b(?<![a-z0-9_-]:)(?:text-xs|text-caption|text-small|text-tiny|text-sm|text-body)(?!-[a-z0-9])\b/;
                    if (sub16pxRegex.test(classStr)) {
                        const upToMatch = content.substring(0, inputMatch.index);
                        const lineNo = upToMatch.split("\n").length;
                        const suppression = checkLineForSuppression(lines, lineNo - 1);
                        if (!suppression.suppressed) {
                            inputZoomViolations.push({
                                file: relPath,
                                line: lineNo,
                                classStr: classStr.trim(),
                                code: inputMatch[0].replace(/\s+/g, " ").substring(0, 120),
                            });
                        }
                    }
                }
        }
    }
};

module.exports = { walkDir, bannedViolations, sizeViolations, weightViolations, emptySuppressions, inputZoomViolations, rawScaleViolations, rawWeightViolations, responsiveJumpViolations };
