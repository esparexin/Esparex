#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

const repoRoot = path.resolve(__dirname, "..");
const backendAppFile = path.join(repoRoot, "backend/api/src/app.ts");

const { normalizeRoutePath, extractMountedPatterns } = require('./api-route-patterns');
function read(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function resolveFirstExistingFile(candidates) {
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(`Unable to locate any candidate file: ${candidates.join(", ")}`);
}

function parseArgs() {
  const scopeArg = process.argv.find((arg) => arg.startsWith("--scope="));
  let scope = scopeArg ? scopeArg.split("=")[1] : "both";
  if (scope === "all") {
    scope = "both";
  }
  if (!["user", "admin", "both"].includes(scope)) {
    throw new Error(`Invalid --scope value: ${scope}`);
  }
  return { scope };
}

function extractBlock(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  if (start === -1) {
    throw new Error(`Unable to locate block marker: ${startMarker}`);
  }

  const end = endMarker ? source.indexOf(endMarker, start) : source.lastIndexOf("} as const");
  if (end === -1) {
    throw new Error(`Unable to locate end marker for block: ${startMarker}`);
  }

  return source.slice(start, end);
}

function extractStaticConstants(block) {
  const constants = [];
  const regex = /^\s*([A-Z0-9_]+)\s*:\s*"([^"]+)"\s*,?\s*$/gm;

  let match = regex.exec(block);
  while (match) {
    constants.push({ key: match[1], path: match[2] });
    match = regex.exec(block);
  }

  return constants;
}

function normalizeInterpolatedPath(rawPath) {
  // Replace simple template placeholders with dynamic segment markers
  return rawPath.replace(/\$\{[^{}]*\}/g, ":param");
}

function extractFunctionConstants(block) {
  const constants = [];
  const fnRegex =
    /([A-Z0-9_]+)\s*:\s*\([^)]*\)\s*=>\s*(`[\s\S]*?`|'[^']*'|"[^"]*")\s*,/g;

  let match = fnRegex.exec(block);
  while (match) {
    const key = match[1];
    const rawLiteral = match[2];
    const unwrapped = rawLiteral.slice(1, -1);
    constants.push({ key, path: normalizeInterpolatedPath(unwrapped) });
    match = fnRegex.exec(block);
  }

  return constants;
}

function checkScope(groupName, constants, backendPatterns) {
  const failures = [];

  for (const constant of constants) {
    const normalizedPath = normalizeRoutePath(constant.path);
    const matched = backendPatterns.some((pattern) =>
      pattern.regex.test(normalizedPath)
    );

    if (!matched) {
      failures.push({
        key: constant.key,
        rawPath: constant.path,
        normalizedPath,
      });
    }
  }

  return {
    groupName,
    checked: constants.length,
    failures,
  };
}

function printReport(reports) {
  let hasFailures = false;

  for (const report of reports) {
    if (report.failures.length > 0) {
      hasFailures = true;
      console.error(`❌ ${report.groupName} API contract drift detected.`);
      for (const failure of report.failures) {
        console.error(
          ` - API_ROUTES.${report.groupName}.${failure.key} = "${failure.rawPath}" (normalized: ${failure.normalizedPath}) is not mounted in backend`
        );
      }
      console.error(
        `Checked ${report.checked} ${report.groupName} route keys, failed ${report.failures.length}.`
      );
      console.error(`\n[HINT] The frontend ${report.groupName}_ROUTES constant has drifted from the backend implementation.`);
      console.error("1. Check if the route is actually mounted in 'backend/api/src/app.ts' or relevant sub-routers.");
      console.error("2. Ensure the path string in the frontend contract exactly matches the backend path.");
      console.error("3. If this is a new route, verify it is properly versioned under /api/v1/.\n");
    } else {
      console.log(
        `✅ ${report.groupName} API contract check passed. Checked ${report.checked} ${report.groupName} route keys.`
      );
    }
  }

  if (hasFailures) {
    process.exit(1);
  }
}

function main() {
  const { scope } = parseArgs();

  const appSource = read(backendAppFile);
  
  // SSOT: Routes are now managed in the shared module
  const userRoutesFile = resolveFirstExistingFile([
    path.join(repoRoot, "shared/src/routes/api/userRoutes.ts"),
    path.join(repoRoot, "shared/src/contracts/api/userRoutes.ts"),
    path.join(repoRoot, "shared/contracts/api/userRoutes.ts"),
  ]);
  const adminRoutesFile = resolveFirstExistingFile([
    path.join(repoRoot, "shared/src/routes/api/adminRoutes.ts"),
    path.join(repoRoot, "shared/src/contracts/api/adminRoutes.ts"),
    path.join(repoRoot, "shared/contracts/api/adminRoutes.ts"),
  ]);

  const userSource = read(userRoutesFile);
  const adminSource = read(adminRoutesFile);

  const userBlock = extractBlock(userSource, "export const USER_ROUTES = {", "} as const;");
  const adminBlock = extractBlock(adminSource, "export const ADMIN_ROUTES = {", "} as const;");

  const userConstants = [
    ...extractStaticConstants(userBlock),
    ...extractFunctionConstants(userBlock),
  ];
  const adminConstants = [
    ...extractStaticConstants(adminBlock),
    ...extractFunctionConstants(adminBlock),
  ];

  const userPatterns = extractMountedPatterns(appSource, "/api/v1");
  const adminPatterns = extractMountedPatterns(appSource, "/api/v1/admin");

  const reports = [];

  if (scope === "user" || scope === "both") {
    reports.push(checkScope("USER", userConstants, userPatterns));
  }
  if (scope === "admin" || scope === "both") {
    reports.push(checkScope("ADMIN", adminConstants, adminPatterns));
  }

  printReport(reports);
}

main();
