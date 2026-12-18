#!/usr/bin/env node

/**
 * enforce-mobile-architecture-guard.js
 *
 * Automated Architecture Guard for Esparex Mobile (`apps/mobile/src`).
 * Enforces strict layer boundaries:
 *
 * 1. Presentation (screens, steps, components) MUST NOT import:
 *    - infrastructure/
 *    - Api* implementations directly
 *    - apiClient directly
 *
 * 2. Presentation Hooks MUST NOT import:
 *    - infrastructure/
 *    - Api* implementations directly
 *    - apiClient directly
 *
 * 3. Application Services & Domain MUST NOT import:
 *    - presentation/
 *    - infrastructure/ (except via bootstrap composition root)
 *    - react / react-native
 */

const fs = require("node:fs");
const path = require("node:path");

const repoRoot = path.resolve(__dirname, "..");
const mobileSrcDir = path.join(repoRoot, "apps", "mobile", "src");

if (!fs.existsSync(mobileSrcDir)) {
  console.log("Mobile package not found, skipping mobile architecture guard.");
  process.exit(0);
}

function toUnixPath(input) {
  return input.replaceAll(path.sep, "/");
}

function walk(dir, output = []) {
  if (!fs.existsSync(dir)) return output;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (["node_modules", "dist", ".expo", "coverage"].includes(entry.name)) continue;

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, output);
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      output.push(fullPath);
    }
  }
  return output;
}

const allFiles = walk(mobileSrcDir);
const violations = [];
const { checkMobileScreens, checkMobileTheme } = require('./mobile-screen-rules');

for (const filePath of allFiles) {
  const relPath = toUnixPath(path.relative(mobileSrcDir, filePath));
  const content = fs.readFileSync(filePath, "utf8");
  const lines = content.split("\n");

  lines.forEach((line, index) => {
    // Only inspect import statements
    if (!/^\s*import\b/.test(line)) return;

    const lineNum = index + 1;

    // Rule 1: Presentation & Presentation Hooks cannot import infrastructure or Api* classes directly
    if (relPath.includes("/presentation/")) {
      if (line.includes("/infrastructure/") || line.includes("infrastructure/api/apiClient")) {
        violations.push({
          file: relPath,
          line: lineNum,
          rule: "Presentation cannot import infrastructure or apiClient directly. Use application hooks/services.",
          code: line.trim(),
        });
      }
      if (/import.*Api[A-Z]\w+/.test(line)) {
        violations.push({
          file: relPath,
          line: lineNum,
          rule: "Presentation cannot import concrete Api* implementations directly. Depend on service abstractions.",
          code: line.trim(),
        });
      }
    }

    // (Concrete Api* / Expo* adapters are allowed to import infrastructure / native modules)
    const isConcreteApiAdapter =
      /(^|\/)Api[A-Z]\w+(\.spec|\.test)?\.ts$/.test(relPath) ||
      relPath.endsWith("ImageUploadService.ts") ||
      relPath.endsWith("ExpoImagePicker.ts") ||
      relPath.includes("/infrastructure/");

    if (
      (relPath.includes("/application/") || relPath.includes("/domain/")) &&
      !relPath.includes("/bootstrap/")
    ) {
      if (line.includes("/presentation/")) {
        violations.push({
          file: relPath,
          line: lineNum,
          rule: "Application services & domain cannot import presentation layer code.",
          code: line.trim(),
        });
      }
      if (line.includes("/infrastructure/") && !isConcreteApiAdapter) {
        violations.push({
          file: relPath,
          line: lineNum,
          rule: "Pure domain models, services, and validators cannot import infrastructure directly.",
          code: line.trim(),
        });
      }
      if (/from\s+['"]react(-native)?['"]/.test(line) && !line.includes("type ")) {
        violations.push({
          file: relPath,
          line: lineNum,
          rule: "Application services & domain cannot import React or React Native UI packages.",
          code: line.trim(),
        });
      }
    }

    // Rule 4: Zero-Capacitor & Legacy Mobile Wrapper Prevention Gate
    if (/@capacitor\b|@ionic\b|cordova\b/i.test(line)) {
      violations.push({
        file: relPath,
        line: lineNum,
        rule: "Capacitor, Ionic, or Cordova legacy packages are strictly forbidden. Use Expo SDK 52 / React Native primitives.",
        code: line.trim(),
      });
    }
  });

  // Rule 5: React Rules-of-Hooks Governance — No hook calls inside try/catch blocks
  if (filePath.endsWith(".tsx") && !filePath.includes(".spec.") && !filePath.includes(".test.")) {
    const tryBlockRegex = /try\s*\{[^}]*\buse[A-Z]\w*\s*\(/gs;
    let match;
    while ((match = tryBlockRegex.exec(content)) !== null) {
      const matchIndex = match.index;
      const lineNum = content.slice(0, matchIndex).split("\n").length;
      violations.push({
        file: relPath,
        line: lineNum,
        rule: "React hooks (use*) must never be called inside try/catch blocks. Provide safe fallback context.",
        code: match[0].replace(/\s+/g, " ").slice(0, 80),
      });
    }
  }

  // Rule 6: Multi-Step Form Wizard Hardware BackHandler Enforcement (Screen level)
  if (
    filePath.endsWith("Screen.tsx") &&
    (relPath.includes("Wizard") || content.includes("WizardStep") || content.includes("STEPS_ORDER"))
  ) {
    if (!content.includes("BackHandler") || !content.includes("hardwareBackPress")) {
      violations.push({
        file: relPath,
        line: 1,
        rule: "Multi-step form wizards on Android must handle hardwareBackPress via BackHandler to prevent losing user progress.",
        code: "Missing BackHandler.addEventListener('hardwareBackPress', ...)",
      });
    }
  }
}

const context = { allFiles, mobileSrcDir, repoRoot, toUnixPath, walk, violations };
checkMobileScreens(context);

// Rule 11: Business Query Canonical Parameter Guard
// Ensures mobile business queries use canonical 'locationId' and 'listingCategoryId' rather than legacy aliases 'city' or 'category'
for (const filePath of allFiles) {
  if (filePath.includes(".spec.") || filePath.includes(".test.")) continue;
  const relPath = toUnixPath(path.relative(mobileSrcDir, filePath));
  if (relPath.includes("Business") || relPath.includes("business")) {
    const content = fs.readFileSync(filePath, "utf8");
    if (
      /\bgetNearbyBusinesses\s*\([^)]*\b(city|category)\s*:/s.test(content) ||
      /\buseNearbyBusinesses\s*\([^)]*\b(city|category)\s*:/s.test(content)
    ) {
      violations.push({
        file: relPath,
        line: 1,
        rule: "Business Query Contract Drift: Passing legacy aliases 'city' or 'category' to business queries is prohibited. Use canonical 'locationId' and 'listingCategoryId' required by publicBusinessQuerySchema.",
        code: "Legacy query parameter alias in " + relPath,
      });
    }
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// EA-059: NativeWind Color Pipeline Rules (RC-1, RC-2, RC-3, RC-4)
//
// These 4 rules prevent re-introduction of the mobile color pipeline failures
// that caused white-text-on-white-background and theme inconsistency.
// The mobile app is light-mode only:
//
//  RC-1: darkMode must NOT be present in apps/mobile/tailwind.config.js
//  RC-2: hsl(var(--...)) CSS custom properties must not be used as NativeWind
//        color values (they are browser-only; unresolvable by StyleSheet.create())
//  RC-3: semantic.dark.* / semantic.light.* must not be hardcoded in navigation
//        tab bar config — always use mobileSemanticColors.light instead
//  RC-4: css-variables.css must not be imported in apps/mobile/global.css
// ──────────────────────────────────────────────────────────────────────────────

checkMobileTheme(context);

if (violations.length > 0) {
  console.error("❌ Mobile Architecture Guard Violations Found:\n");
  for (const v of violations) {
    console.error(`  [${v.file}:${v.line}] ${v.rule}`);
    console.error(`    > ${v.code}\n`);
  }
  process.exit(1);
} else {
  console.log("✅ Mobile Architecture Guard: All mobile layer boundaries, hook hygiene, screen registry, and platform rules clean.");
  process.exit(0);
}
