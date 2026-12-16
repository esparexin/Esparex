#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const repoRoot = path.resolve(__dirname, "..");

const TARGET_DIRECTORIES = [
    path.join(repoRoot, "apps", "web", "src"),
    path.join(repoRoot, "apps", "admin", "src"),
    path.join(repoRoot, "apps", "mobile", "src"),
    path.join(repoRoot, "packages", "ui", "src"),
    path.join(repoRoot, "packages", "mobile-ui", "src"),
];

const SSOT_TOKEN_FILE = path.join(repoRoot, "packages", "ui", "src", "tokens", "typography.ts");

// Verify SSOT token file exists
if (!fs.existsSync(SSOT_TOKEN_FILE)) {
    console.error(`❌ Typography SSOT Governance Error: SSOT token file not found at ${SSOT_TOKEN_FILE}`);
    process.exit(1);
}

const ssotContent = fs.readFileSync(SSOT_TOKEN_FILE, "utf-8");
const expectedTokens = ["display", "h1", "h2", "h3", "h4", "body-lg", "body", "small", "caption", "tiny"];
const missingTokens = expectedTokens.filter(token => !ssotContent.includes(`'${token}'`) && !ssotContent.includes(`"${token}"`));

if (missingTokens.length > 0) {
    console.error(`❌ Typography SSOT Governance Error: Expected tokens missing from ${SSOT_TOKEN_FILE}: ${missingTokens.join(", ")}`);
    process.exit(1);
}

const { walkDir, bannedViolations, sizeViolations, weightViolations, emptySuppressions, inputZoomViolations, rawScaleViolations, rawWeightViolations, responsiveJumpViolations } = require('./typography-violations');

for (const dir of TARGET_DIRECTORIES) {
    walkDir(dir);
}

let hasErrors = false;

if (bannedViolations.length > 0) {
    hasErrors = true;
    console.error("\n❌ Typography SSOT Governance Gate Violation: Banned (Retired) Token Detected!");
    console.error("The following typography tokens have been permanently retired from the Esparex SSOT.");
    console.error("They are absolutely prohibited. No suppression is allowed for banned tokens.\n");
    for (const v of bannedViolations) {
        console.error(`  ✗ ${v.file}:${v.line}`);
        console.error(`    Token:   ${v.token}`);
        console.error(`    Remedy:  ${v.remedy}`);
        console.error(`    Code:    ${v.code}\n`);
    }
}

if (emptySuppressions.length > 0) {
    hasErrors = true;
    console.error("\n❌ Typography SSOT Governance Gate Violation: Empty Suppressions Detected!");
    console.error("The `typography-ssot-ignore` comment requires a documented justification reason.");
    console.error("Format: `// typography-ssot-ignore: <reason for arbitrary utility>`\n");
    for (const s of emptySuppressions) {
        console.error(`  - ${s.file}:${s.line}`);
        console.error(`    Code: ${s.code}`);
    }
}

if (sizeViolations.length > 0) {
    hasErrors = true;
    console.error("\n❌ Typography SSOT Governance Gate Violation: Arbitrary Font Size Utilities Detected!");
    console.error("Arbitrary pixel/rem font size utilities (e.g. `text-[10px]`, `text-[1.2rem]`) are strictly prohibited.");
    console.error("Use approved SSOT tokens from `packages/ui/src/tokens/typography.ts` instead:");
    console.error("  - 11px -> `text-tiny`");
    console.error("  - 12px -> `text-caption`");
    console.error("  - 13px -> `text-small`");
    console.error("  - 14px -> `text-body`");
    console.error("  - 16px -> `text-body-lg`");
    console.error("  - 18px -> `text-h4`");
    console.error("  - 20px -> `text-h3`");
    console.error("  - 24px -> `text-h2`");
    console.error("  - 30px -> `text-h1`");
    console.error("  - 36px -> `text-display`\n");
    for (const v of sizeViolations) {
        console.error(`  - ${v.file}:${v.line}`);
        console.error(`    Matches: ${v.matches.join(", ")}`);
        console.error(`    Code: ${v.code}\n`);
    }
}

if (weightViolations.length > 0) {
    hasErrors = true;
    console.error("\n❌ Typography SSOT Governance Gate Violation: Arbitrary Font Weight Utilities Detected!");
    console.error("Arbitrary bracket font weight utilities (e.g. `font-[600]`) are strictly prohibited.");
    console.error("Use approved SSOT font weights (`font-normal`, `font-medium`, `font-semibold`, `font-bold`).\n");
    for (const v of weightViolations) {
        console.error(`  - ${v.file}:${v.line}`);
        console.error(`    Matches: ${v.matches.join(", ")}`);
        console.error(`    Code: ${v.code}\n`);
    }
}

if (inputZoomViolations.length > 0) {
    hasErrors = true;
    console.error("\n❌ Typography SSOT Governance Gate Violation: Mobile Input Zoom Vulnerability Detected!");
    console.error("Form inputs (<input>, <textarea>, <select>) must render with font-size >= 16px on mobile viewports (< md:).");
    console.error("Using sub-16px font sizes (text-caption, text-xs, text-small, text-tiny, or standalone text-sm/text-body) triggers automatic iOS Safari / WebKit viewport zoom.");
    console.error("Remedy: Use responsive tokens `text-base md:text-sm` or `text-body-lg md:text-body`.\n");
    for (const v of inputZoomViolations) {
        console.error(`  - ${v.file}:${v.line}`);
        console.error(`    Class:   ${v.classStr}`);
        console.error(`    Code:    ${v.code}\n`);
    }
}

if (rawScaleViolations.length > 0) {
    hasErrors = true;
    console.error("\n❌ Typography SSOT Governance Gate Violation: Raw Tailwind Type Scale Classes Detected!");
    console.error("Raw Tailwind size classes (text-xs, text-sm, text-base, text-lg, text-xl, etc.) bypass the SSOT token contract.");
    console.error("Remedy: Use canonical SSOT tokens from @esparex/design-tokens:");
    console.error("  - text-tiny (11px), text-caption (12px), text-small (13px), text-body (14px), text-body-lg (16px), text-h4 (18px), text-h3 (20px), text-h2 (24px), text-h1 (30px), text-display (36px)\n");
    for (const v of rawScaleViolations) {
        console.error(`  - ${v.file}:${v.line}`);
        console.error(`    Token:  ${v.token}`);
        console.error(`    Remedy: ${v.remedy}`);
        console.error(`    Code:   ${v.code}\n`);
    }
}

if (rawWeightViolations.length > 0) {
    hasErrors = true;
    console.error("\n❌ Typography SSOT Governance Gate Violation: Non-SSOT Font Weight Utilities Detected!");
    console.error("Font weights outside the SSOT set (font-black, font-extrabold, font-thin, etc.) degrade Geist typography consistency.");
    console.error("Use approved SSOT font weights: font-normal (400), font-medium (500), font-semibold (600), font-bold (700).\n");
    for (const v of rawWeightViolations) {
        console.error(`  - ${v.file}:${v.line}`);
        console.error(`    Token:  ${v.token}`);
        console.error(`    Remedy: ${v.remedy}`);
        console.error(`    Code:   ${v.code}\n`);
    }
}

if (responsiveJumpViolations.length > 0) {
    hasErrors = true;
    console.error("\n❌ Typography SSOT Governance Gate Violation: Responsive Typography Jumps Detected!");
    console.error("Responsive jumps like `text-caption sm:text-body` cause layout shifting and mobile font inconsistency.");
    console.error("Remedy: Use a single canonical token across all viewports.\n");
    for (const v of responsiveJumpViolations) {
        console.error(`  - ${v.file}:${v.line}`);
        console.error(`    Token:  ${v.token}`);
        console.error(`    Remedy: ${v.remedy}`);
        console.error(`    Code:   ${v.code}\n`);
    }
}

if (hasErrors) {
    process.exit(1);
} else {
    console.log("✅ Typography SSOT Governance Gate Passed — 0 banned tokens, 0 raw type scale tokens, 0 non-SSOT weights, 0 responsive jumps, 0 mobile input zoom vulnerabilities found.");
}
