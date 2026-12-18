const fs = require("node:fs");
const path = require("node:path");

const repoRoot = path.resolve(__dirname, "..");
const RESERVED_STATIC_SEGMENTS = new Set([
  "create",
  "new",
  "edit",
  "admin",
  "api",
  "login",
  "register",
  "search",
  "settings",
  "me",
]);

const GUARDED_DYNAMIC_PARENTS = new Set([
  "/ads",
  "/business",
  "/services",
  "/brands",
  "/models",
  "/spare-parts",
  "/category",
]);

// Legacy collisions acknowledged for backwards compatibility until route migration is complete.
const RESERVED_COLLISION_ALLOWLIST = new Set(["/business::edit"]);

const pageOrRoutePattern = /^(page|route)\.(t|j)sx?$/;
const dynamicSegmentPattern = /^\[[^\]]+\]$/;
const catchAllPattern = /^\[\.\.\.[^\]]+\]$/;
const optionalCatchAllPattern = /^\[\[\.\.\.[^\]]+\]\]$/;

function isRouteGroup(segment) {
  return segment.startsWith("(") && segment.endsWith(")");
}

function isParallelSegment(segment) {
  return segment.startsWith("@");
}

function isDynamicSegment(segment) {
  return dynamicSegmentPattern.test(segment);
}

function toCanonicalSegment(segment) {
  if (optionalCatchAllPattern.test(segment)) return "[[...param]]";
  if (catchAllPattern.test(segment)) return "[...param]";
  if (dynamicSegmentPattern.test(segment)) return "[param]";
  return segment;
}

function normalizeSegments(segments) {
  return segments.filter(
    (segment) => !isRouteGroup(segment) && !isParallelSegment(segment)
  );
}

function toDisplayPath(segments) {
  if (!segments.length) return "/";
  return `/${segments.join("/")}`;
}

function collectFrontendRoutes(rootDir) {
  const routes = [];

  function walk(currentDir, relativeSegments) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    const routeFiles = entries
      .filter((entry) => entry.isFile() && pageOrRoutePattern.test(entry.name))
      .map((entry) => entry.name);

    for (const fileName of routeFiles) {
      routes.push({
        segments: normalizeSegments(relativeSegments),
        sourceFile: path.relative(repoRoot, path.join(currentDir, fileName)),
      });
    }

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      walk(path.join(currentDir, entry.name), [...relativeSegments, entry.name]);
    }
  }

  walk(rootDir, []);
  return routes;
}

function findFrontendDuplicateRoutes(routes) {
  const routeMap = new Map();
  const duplicates = [];

  for (const route of routes) {
    const canonicalPath = toDisplayPath(route.segments.map(toCanonicalSegment));
    const existing = routeMap.get(canonicalPath) || [];
    existing.push(route.sourceFile);
    routeMap.set(canonicalPath, existing);
  }

  for (const [canonicalPath, files] of routeMap.entries()) {
    if (files.length < 2) continue;
    duplicates.push({ canonicalPath, files });
  }

  return duplicates;
}

function findFrontendDynamicStaticRisks(routes) {
  const siblingMap = new Map();
  const risks = [];
  const allowlistedRisks = [];

  for (const route of routes) {
    if (!route.segments.length) continue;
    const parentSegments = route.segments.slice(0, -1);
    const leaf = route.segments[route.segments.length - 1];
    const parentPath = toDisplayPath(parentSegments);

    const current = siblingMap.get(parentPath) || {
      dynamicChildren: new Set(),
      staticChildren: new Set(),
    };

    if (isDynamicSegment(leaf)) {
      current.dynamicChildren.add(leaf);
    } else {
      current.staticChildren.add(leaf);
    }

    siblingMap.set(parentPath, current);
  }

  for (const [parentPath, entry] of siblingMap.entries()) {
    if (entry.dynamicChildren.size === 0) continue;
    if (!GUARDED_DYNAMIC_PARENTS.has(parentPath)) continue;

    const riskyStatics = [...entry.staticChildren].filter((segment) =>
      RESERVED_STATIC_SEGMENTS.has(segment)
    );

    if (riskyStatics.length === 0) continue;

    const blockingStatics = riskyStatics.filter(
      (segment) => !RESERVED_COLLISION_ALLOWLIST.has(`${parentPath}::${segment}`)
    );
    const ignoredStatics = riskyStatics.filter((segment) =>
      RESERVED_COLLISION_ALLOWLIST.has(`${parentPath}::${segment}`)
    );

    if (ignoredStatics.length > 0) {
      allowlistedRisks.push({
        parentPath,
        dynamicChildren: [...entry.dynamicChildren],
        riskyStatics: ignoredStatics,
      });
    }

    if (blockingStatics.length === 0) continue;

    risks.push({
      parentPath,
      dynamicChildren: [...entry.dynamicChildren],
      riskyStatics: blockingStatics,
    });
  }

  return { risks, allowlistedRisks };
}

module.exports = { collectFrontendRoutes, findFrontendDuplicateRoutes, findFrontendDynamicStaticRisks };
