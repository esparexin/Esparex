const fs = require("node:fs");
const path = require("node:path");

const repoRoot = path.resolve(__dirname, "..");
const backendAppFile = path.join(repoRoot, "backend/api/src/app.ts");

const METHOD_REGEX =
  /\b([A-Za-z_$][A-Za-z0-9_$]*)\.(get|post|put|patch|delete)\(\s*['"`]([^'"`]+)['"`]/g;
const SUBROUTER_REGEX =
  /\b([A-Za-z_$][A-Za-z0-9_$]*)\.use\(\s*['"`]([^'"`]+)['"`]\s*,\s*([A-Za-z_$][A-Za-z0-9_$]*)\s*\)/g;

function read(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function extractRouteModuleImports(source, relativeToDir) {
  const imports = new Map();
  const importRegex = /import\s+([^;]+?)\s+from\s+['"]([^'"]+)['"]/g;

  let match = importRegex.exec(source);
  while (match) {
    const spec = match[1].trim();
    const importPath = match[2];

    if (!importPath.startsWith("./")) {
      match = importRegex.exec(source);
      continue;
    }

    const resolvedFile = path.resolve(
      relativeToDir,
      importPath.endsWith(".ts") ? importPath : `${importPath}.ts`
    );

    if (spec.startsWith("{")) {
      const named = spec.replace(/^\{|\}$/g, "").split(",");
      for (const item of named) {
        const trimmed = item.trim();
        if (!trimmed) continue;
        const parts = trimmed.split(/\s+as\s+/);
        const localName = (parts[1] || parts[0]).trim();
        imports.set(localName, resolvedFile);
      }
      match = importRegex.exec(source);
      continue;
    }

    const [defaultImport] = spec.split(",");
    if (defaultImport && !defaultImport.includes("{")) {
      imports.set(defaultImport.trim(), resolvedFile);
    }

    const namedMatch = spec.match(/\{([^}]+)\}/);
    if (namedMatch) {
      const named = namedMatch[1].split(",");
      for (const item of named) {
        const trimmed = item.trim();
        if (!trimmed) continue;
        const parts = trimmed.split(/\s+as\s+/);
        const localName = (parts[1] || parts[0]).trim();
        imports.set(localName, resolvedFile);
      }
    }

    match = importRegex.exec(source);
  }

  return imports;
}

function joinPaths(base, segment) {
  const normalizedBase = base === "/" ? "" : base.replace(/\/+$/, "");
  const normalizedSegment = segment === "/" ? "" : segment.replace(/^\/+/, "");
  const joined = `/${[normalizedBase.replace(/^\/+/, ""), normalizedSegment]
    .filter(Boolean)
    .join("/")}`;
  return joined === "" ? "/" : joined;
}

function toRegex(pattern) {
  const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const withParams = escaped.replace(/:[A-Za-z0-9_]+/g, "[^/]+");
  return new RegExp(`^${withParams}$`);
}

function normalizeRoutePath(routePath, namespace) {
  const [pathOnly] = routePath.split("?");
  const withLeadingSlash = pathOnly.startsWith("/") ? pathOnly : `/${pathOnly}`;
  const normalized = withLeadingSlash.replace(/\/+$/, "") || "/";

  if (namespace === "user") {
    return normalized;
  }
  return normalized;
}

function collectPatternsFromRouteFile(routeFilePath, mountPrefix, visited) {
  const key = `${routeFilePath}::${mountPrefix}`;
  if (visited.has(key)) return [];
  visited.add(key);

  if (!fs.existsSync(routeFilePath)) return [];

  const source = read(routeFilePath);
  const fileDir = path.dirname(routeFilePath);
  const imports = extractRouteModuleImports(source, fileDir);

  const patterns = [{ method: "ANY", pattern: mountPrefix }];

  let methodMatch = METHOD_REGEX.exec(source);
  while (methodMatch) {
    const routePath = methodMatch[3];
    patterns.push({
      method: methodMatch[2].toUpperCase(),
      pattern: routePath === "/" ? mountPrefix : joinPaths(mountPrefix, routePath),
    });
    methodMatch = METHOD_REGEX.exec(source);
  }
  METHOD_REGEX.lastIndex = 0;

  let subrouterMatch = SUBROUTER_REGEX.exec(source);
  while (subrouterMatch) {
    const childMountPath = subrouterMatch[2];
    const childModule = subrouterMatch[3];
    const childFile = imports.get(childModule);

    if (childFile) {
      const childPrefix =
        childMountPath === "/" ? mountPrefix : joinPaths(mountPrefix, childMountPath);
      patterns.push(
        ...collectPatternsFromRouteFile(childFile, childPrefix, visited)
      );
    }

    subrouterMatch = SUBROUTER_REGEX.exec(source);
  }
  SUBROUTER_REGEX.lastIndex = 0;

  return patterns;
}

function extractMountedPatterns(appSource, namespaceBase) {
  const appDir = path.dirname(backendAppFile);
  const imports = extractRouteModuleImports(appSource, appDir);

  const mountRegex =
    /app\.use\(\s*['"]([^'"]+)['"]\s*,\s*([A-Za-z_$][A-Za-z0-9_$]*)\s*\)/g;
  const mounts = [];

  let match = mountRegex.exec(appSource);
  while (match) {
    const mountedPath = match[1];
    const moduleName = match[2];

    if (!mountedPath.startsWith(namespaceBase)) {
      match = mountRegex.exec(appSource);
      continue;
    }

    const localPrefix = mountedPath.slice(namespaceBase.length) || "/";
    const routeFilePath = imports.get(moduleName);
    if (routeFilePath) {
      mounts.push({ localPrefix, routeFilePath });
    }

    match = mountRegex.exec(appSource);
  }

  const patterns = [];
  const visited = new Set();
  for (const mount of mounts) {
    patterns.push(
      ...collectPatternsFromRouteFile(mount.routeFilePath, normalizeRoutePath(mount.localPrefix), visited)
    );
  }

  return patterns.map((entry) => ({ ...entry, regex: toRegex(entry.pattern) }));
}

module.exports = { normalizeRoutePath, extractMountedPatterns };
