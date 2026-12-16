#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

const repoRoot = path.resolve(__dirname, "..");
const frontendAppRoot = path.join(repoRoot, "apps", "web", "src", "app");
const backendAppFile = path.join(repoRoot, "backend/api", "src", "app.ts");

const { collectFrontendRoutes, findFrontendDuplicateRoutes, findFrontendDynamicStaticRisks } = require('./frontend-route-collisions');
function exists(filePath) {
  return fs.existsSync(filePath);
}

function findBackendMountDuplicates() {
  if (!exists(backendAppFile)) return [];

  const source = fs.readFileSync(backendAppFile, "utf8");
  const mountRegex =
    /app\.use\(\s*['"`]([^'"`]+)['"`]\s*,\s*([A-Za-z_$][A-Za-z0-9_$]*)/g;
  const mounts = new Map();
  const duplicates = [];

  let match = mountRegex.exec(source);
  while (match) {
    const mountPath = match[1];
    const mountTarget = match[2];
    if (!mountPath.startsWith("/api/")) {
      match = mountRegex.exec(source);
      continue;
    }

    const mountKey = `${mountPath}::${mountTarget}`;
    const count = mounts.get(mountKey) || 0;
    mounts.set(mountKey, count + 1);
    match = mountRegex.exec(source);
  }

  for (const [mountKey, count] of mounts.entries()) {
    if (count > 1) {
      const [mountPath, mountTarget] = mountKey.split("::");
      duplicates.push({ mountPath, mountTarget, count });
    }
  }

  return duplicates;
}

function main() {
  if (!exists(frontendAppRoot)) {
    console.error("❌ Missing frontend app directory: apps/web/src/app");
    process.exit(1);
  }

  const frontendRoutes = collectFrontendRoutes(frontendAppRoot);
  const frontendDuplicates = findFrontendDuplicateRoutes(frontendRoutes);
  const { risks: frontendRisks, allowlistedRisks } = findFrontendDynamicStaticRisks(frontendRoutes);
  const backendMountDuplicates = findBackendMountDuplicates();

  if (
    frontendDuplicates.length === 0 &&
    frontendRisks.length === 0 &&
    backendMountDuplicates.length === 0
  ) {
    console.log("✅ Route collision guard passed.");
    return;
  }

  console.error("❌ Route collision guard failed.");

  if (frontendDuplicates.length > 0) {
    console.error("\nFrontend duplicate route patterns:");
    for (const duplicate of frontendDuplicates) {
      console.error(`- ${duplicate.canonicalPath}`);
      for (const file of duplicate.files) {
        console.error(`  - ${file}`);
      }
    }
  }

  if (frontendRisks.length > 0) {
    console.error("\nFrontend dynamic/static reserved collisions:");
    for (const risk of frontendRisks) {
      console.error(
        `- ${risk.parentPath}: dynamic [${risk.dynamicChildren.join(
          ", "
        )}] conflicts with reserved static [${risk.riskyStatics.join(", ")}]`
      );
    }
  }

  if (allowlistedRisks.length > 0) {
    console.warn("\nFrontend reserved collisions (allowlisted legacy):");
    for (const risk of allowlistedRisks) {
      console.warn(
        `- ${risk.parentPath}: dynamic [${risk.dynamicChildren.join(
          ", "
        )}] overlaps allowlisted static [${risk.riskyStatics.join(", ")}]`
      );
    }
  }

  if (backendMountDuplicates.length > 0) {
    console.error("\nBackend duplicate API mount paths:");
    for (const duplicate of backendMountDuplicates) {
      console.error(
        `- ${duplicate.mountPath} with ${duplicate.mountTarget} (declared ${duplicate.count} times)`
      );
    }
  }

  console.error("\n💡 HINT: Next.js routing priority favors static segments. Dynamic segments starting with [param] may be shadowed by reserved paths like /create or /edit.");
  console.error("   Action: Rename the static segment if it conflicts with a dynamic parameter, or use a Route Group (parentheses) to adjust visibility.");

  process.exit(1);
}

main();
