# Workspace Tooling & Compiling Standards

This reference documents package management, build tools, and linter configurations.

---

## 1. Package Manager & Workspaces
- **Package Manager**: Use the npm version pinned by `packageManager` in [package.json](../../../../package.json) with [Node](../../../../.nvmrc) and the [root lockfile](../../../../package-lock.json). Do not run yarn, pnpm, or other custom runners unless explicitly authorized.
- **Monorepo Structure**: Uses npm workspaces. Execute commands workspace-wide using the `-w` flag:
  ```bash
  npm run build -w @esparex/shared
  ```

---

## 2. Formatting & Linting
- **Linter**: **ESLint** (v9.x).
- **Code Formatter**: Prettier.
- **Unused Imports Enforcement**: ESLint is configured to fail builds if there are new unused imports. Run linting using `npm run lint`.

---

## 3. Compiler Boundaries
- **Language**: TypeScript (`typescript`).
- **Workspace Build Order**: Follow the root [build script](../../../../package.json) and [CI workflow](../../../../.github/workflows/ci.yml). Run `npm run type-check` separately for workspace type safety.
