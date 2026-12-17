const fs = require("node:fs");
const path = require("node:path");
function checkMobileScreens({ allFiles, mobileSrcDir, repoRoot, toUnixPath, walk, violations }) {
  // Rule 7: Orphan Screen Prevention Gate (All presentation screens must be registered in navigation)
  const navigationFiles = walk(path.join(mobileSrcDir, "navigation"));
  const navigationContent = navigationFiles.map((f) => fs.readFileSync(f, "utf8")).join("\n");
  const screenFiles = allFiles.filter(
    (f) =>
      f.includes(path.sep + "presentation" + path.sep + "screens" + path.sep) &&
      f.endsWith(".tsx") &&
      !f.includes(".spec.") &&
      !f.includes(".test.") &&
      !f.includes(".styles.")
  );

  for (const screenFile of screenFiles) {
    const screenName = path.basename(screenFile, ".tsx");
    if (!navigationContent.includes(screenName)) {
      const relScreenPath = toUnixPath(path.relative(mobileSrcDir, screenFile));
      violations.push({
        file: relScreenPath,
        line: 1,
        rule: "Dead/Orphan Screen Detected: Every screen component must be mounted in a navigation stack or registered in routes.ts.",
        code: `Screen '${screenName}' is not referenced in apps/mobile/src/navigation/`,
      });
    }
  }

  // Global Repository Capacitor Artifact Prevention Check
  const forbiddenCapacitorFiles = [
    "apps/mobile/capacitor.config.ts",
    "apps/mobile/capacitor.config.json",
    "capacitor.config.ts",
    "capacitor.config.json"
  ];

  for (const relFile of forbiddenCapacitorFiles) {
    const fullCheckPath = path.join(repoRoot, relFile);
    if (fs.existsSync(fullCheckPath)) {
      violations.push({
        file: relFile,
        line: 1,
        rule: "Capacitor configuration file detected. Capacitor architecture is deprecated and prohibited.",
        code: "capacitor.config.*",
      });
    }
  }

  // Rule 8: Category SSOT Ownership Guard
  // Ensures no duplicate getCategories methods are declared in listing services or repositories
  for (const filePath of allFiles) {
    const relPath = toUnixPath(path.relative(mobileSrcDir, filePath));
    if (
      relPath.endsWith("ListingService.ts") ||
      relPath.endsWith("IListingRepository.ts") ||
      relPath.endsWith("ApiListingRepository.ts")
    ) {
      const content = fs.readFileSync(filePath, "utf8");
      if (/\bgetCategories\s*\(/.test(content)) {
        violations.push({
          file: relPath,
          line: 1,
          rule: "Category SSOT Violation: Categories must be accessed solely via CategoryService. Do not duplicate getCategories() in listing services or repositories.",
          code: "getCategories() declared in " + relPath,
        });
      }
    }
  }

  // Rule 9: Device Condition SSOT Filter Guard
  // Prevents zombie condition options (new, used_like_new, used_good, used_fair) in mobile search filters
  const filterModalPath = path.join(mobileSrcDir, "features", "listings", "presentation", "components", "FilterModal.tsx");
  if (fs.existsSync(filterModalPath)) {
    const filterModalContent = fs.readFileSync(filterModalPath, "utf8");
    if (/['"]used_like_new['"]|['"]used_good['"]|['"]used_fair['"]/.test(filterModalContent)) {
      violations.push({
        file: "features/listings/presentation/components/FilterModal.tsx",
        line: 1,
        rule: "Zombie Filter Option Detected: FilterModal must use canonical 'power_on' and 'power_off' options matching backend schema and domain model.",
        code: "Non-canonical condition option detected in FilterModal.tsx",
      });
    }
  }

  // Rule 10: Zero Hardcoded/Dummy Phone Numbers Gate
  // Enforces that phone numbers in mobile presentation are fetched dynamically from backend services, never hardcoded.
  for (const filePath of allFiles) {
    if (filePath.includes(".spec.") || filePath.includes(".test.")) continue;
    const content = fs.readFileSync(filePath, "utf8");
    if (
      /Linking\.openURL\(\s*['"`]tel:(?:1800000000|\+?1234567890|0000000000)['"`]\s*\)/.test(content) ||
      /tel:1800\d{6}/.test(content)
    ) {
      const relPath = toUnixPath(path.relative(mobileSrcDir, filePath));
      violations.push({
        file: relPath,
        line: 1,
        rule: "Hardcoded Phone Number Gate: Dummy/hardcoded phone numbers are strictly prohibited. Fetch verified phone numbers dynamically via ListingService.getListingPhone().",
        code: "Hardcoded tel: URL found in " + relPath,
      });
    }
  }
}
function checkMobileTheme({ mobileSrcDir, repoRoot, toUnixPath, walk, violations }) {
  // EA-059 Rule A (updated): Prevent darkMode from being re-added to the mobile Tailwind config.
  // The app is intentionally light-mode only. Adding darkMode: 'media' would re-enable
  // dark: variant class generation and re-introduce the colour inconsistency risk.
  const mobileTailwindConfigPath = path.join(repoRoot, "apps", "mobile", "tailwind.config.js");
  if (fs.existsSync(mobileTailwindConfigPath)) {
    const tailwindConfigContent = fs.readFileSync(mobileTailwindConfigPath, "utf8");
    const nonCommentLines = tailwindConfigContent.split("\n").filter((l) => !l.trimStart().startsWith("//"));
    if (/darkMode\s*:/.test(nonCommentLines.join("\n"))) {
      violations.push({
        file: "apps/mobile/tailwind.config.js",
        line: 1,
        rule: "[EA-059/RC-1] darkMode key detected in apps/mobile/tailwind.config.js. " +
              "The Esparex mobile app is light-mode only. Omit darkMode so NativeWind does " +
              "not generate dark: variant classes that are not supported or needed.",
        code: "darkMode key found — remove it to enforce light-mode only policy",
      });
    }
  }

  // EA-059 Rule B: Detect hsl(var(--...)) CSS custom properties in mobile Tailwind config (RC-2)
  if (fs.existsSync(mobileTailwindConfigPath)) {
    const tailwindConfigContent = fs.readFileSync(mobileTailwindConfigPath, "utf8");
    const hslVarMatches = tailwindConfigContent.match(/hsl\(var\(--[\w-]+\)\)/g);
    if (hslVarMatches && hslVarMatches.length > 0) {
      violations.push({
        file: "apps/mobile/tailwind.config.js",
        line: 1,
        rule: "[EA-059/RC-2] CSS custom properties (hsl(var(--...))) detected in mobile Tailwind config. " +
              "React Native cannot resolve CSS variables at StyleSheet.create() build time. " +
              "Use concrete hex values from @esparex/design-tokens mobileSemanticColors instead.",
        code: `Found: ${hslVarMatches.slice(0, 3).join(", ")}${hslVarMatches.length > 3 ? " ..." : ""}`,
      });
    }
  }

  // EA-059 Rule C: Detect hardcoded semantic.dark.* or semantic.light.* in navigation files (RC-3)
  const navigationDir = path.join(mobileSrcDir, "navigation");
  const navigationSourceFiles = walk(navigationDir).filter((f) => /\.(ts|tsx)$/.test(f));
  for (const navFile of navigationSourceFiles) {
    if (navFile.includes(".spec.") || navFile.includes(".test.")) continue;
    const navContent = fs.readFileSync(navFile, "utf8");
    const navLines = navContent.split("\n");
    navLines.forEach((line, idx) => {
      if (/semantic\.(dark|light)\./.test(line) && !line.trimStart().startsWith("//")) {
        violations.push({
          file: toUnixPath(path.relative(mobileSrcDir, navFile)),
          line: idx + 1,
          rule: "[EA-059/RC-3] Hardcoded semantic.dark.* / semantic.light.* detected in navigation. " +
                "These values are static and do not follow the light-mode only policy. " +
                "Use mobileSemanticColors.light from @esparex/design-tokens.",
          code: line.trim(),
        });
      }
    });
  }

  // EA-059 Rule D: Detect @import of css-variables.css in apps/mobile/global.css (RC-4)
  const mobileGlobalCssPath = path.join(repoRoot, "apps", "mobile", "global.css");
  if (fs.existsSync(mobileGlobalCssPath)) {
    const globalCssLines = fs.readFileSync(mobileGlobalCssPath, "utf8").split("\n");
    const badImportLine = globalCssLines.find(
      (l) => l.trimStart().startsWith("@import") && l.includes("css-variables.css")
    );
    if (badImportLine) {
      violations.push({
        file: "apps/mobile/global.css",
        line: globalCssLines.indexOf(badImportLine) + 1,
        rule: "[EA-059/RC-4] @import of css-variables.css detected in apps/mobile/global.css. " +
              "This file uses :root / .dark CSS selectors which have no effect in React Native. " +
              "Colors must be defined as concrete hex values in tailwind.config.js via mobileSemanticColors.",
        code: badImportLine.trim(),
      });
    }
  }
}

module.exports = { checkMobileScreens, checkMobileTheme };
