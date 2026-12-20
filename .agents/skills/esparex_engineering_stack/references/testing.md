# Testing Stack Conventions

This document maps the testing frameworks and guidelines for the monorepo workspaces.

---

## 1. Approved Testing Tools

We use specific testing tools per package:

- **Core Layer (`core`)**: Jest + `ts-jest`.
- **Backend API (`backend/api`)**: Jest + `ts-jest` + `light-my-request`.
- **Web App (`apps/web`)**: Vitest (unit tests) + Playwright (E2E tests).
- **Admin App (`apps/admin`)**: Vitest for unit tests and Playwright for browser regression tests.

---

## 2. Test Execution Commands

- **Run the root test suite**:
  ```bash
  npm run test
  ```
- **Run frontend E2E regression tests**:
  ```bash
  npm run e2e
  ```
- **Run API coverage and verify each affected workspace against the [coverage thresholds](../../../../docs/governance/TESTING-GOVERNANCE.md#2-coverage-thresholds)**:
  ```bash
  npm run test:coverage -w @esparex/backend-api
  ```

---

## 3. Test Invariants
- **No Skips in CI**: Skip blocks (`describe.skip`, `it.skip`) must not be committed to integration test suites.
- **Coverage Boundaries**: New logic additions must satisfy the workspace-specific coverage minimum threshold (measured by Jest/Vitest reports).
