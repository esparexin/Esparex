# Esparex Engineering Handbook — The Entry Point

> **Status:** Living · **Owner:** Engineering Governance · For every engineer, first day and every day.
Start with [AGENTS.md](../../AGENTS.md). Use this handbook to find the owner of each requirement.

## 1. Project Overview

See [product and workspace boundaries](../../ARCHITECTURE.md#product-and-workspace-boundaries) and the [platform operating model](../architecture/PLATFORM_ARCHITECTURE.md).

## 2. Operating Principles (non-negotiables)

1. Business rules live in `core`; UIs present pre-computed fields only.
2. Contracts in `@esparex/contracts` are the SSOT for every schema.
3. One component per screen (responsive via CSS); no local primitives.
4. Accessibility (WCAG 2.2 AA) is a merge gate, not an afterthought.
5. Read-only audits; remediation via approved waves.
6. Zero suppressions; zero magic values; zero secrets in code.
7. Every change ships with Evidence: tests + guards + docs update.

## 3. Repository Layout

Use the [repository structure](REPOSITORY-GOVERNANCE.md#1-folder-structure-authoritative) for placement and [CODEOWNERS](../../.github/CODEOWNERS) for review.

## 4. How to Work (per-ticket formula)

1. **Discover first** — `grep`/search SSOTs (contracts, ui, hooks, services) before writing any code.
2. **ALWAYS route through reviewers:** PR description must include [Change Impact Analysis](../../.github/PULL_REQUEST_TEMPLATE.md) and a link to any required ADR (§12).
3. Commit Conventional; label; milestone `wave-N`.
4. Follow [contribution checks](../../CONTRIBUTING.md), [test requirements](TESTING-GOVERNANCE.md#5-quality-gates-integration) and package guards.
5. CI runs `repo:gate` — green required to merge.

## 5. SSOT / Contracts

- `packages/contracts` = DTOs + zod schemas. No local schema copies.
- Mapper-only boundary translation (Application/Infrastructure mappers).
- Formatters: 1 per domain concept in core services — no UI formatter clones.
- Verifier: `npm run repo:ssot` / `guard:shared-ssot`.

## 6. Design System

- Tokens (3-layer) from `@esparex/design-tokens`; primitives from `@esparex/ui` / `mobile-ui`.
- **Never** implement Button/Input/Dialog/Table locally (AGENTS Do-Not-Duplicate list).
- Dark mode via tokens; responsive = CSS breakpoints.
- a11y audit = 10-part mandatory checklist (AGENTS) before any UI PR.
- Manual: [UI governance](../../packages/ui/GOVERNANCE.md) and [technical specification](../architecture/UI_TECHNICAL_SPECIFICATION.md).

## 7. APIs

- `/api/v1`, canonical envelope (`success|data|meta|error`), pagination meta, zod validation.
- OpenAPI annotations required (RC ≥ 50% coverage gate).
- See `API-GOVERNANCE.md`.

## 8. Database

- Models in core; indexes justified + TTL named; transactions session-based; no hard deletes (guard).
- `DATABASE-GOVERNANCE.md`.

## 9. Security

- JWT + CSRF web/admin; OTP HMAC-hashed; prod OTP provider=msg91 (F51 — no launch w/ test provider).
- Secrets via env sync only; `repo:secret` nightly; SECURITY-GOVERNANCE.md.

## 10. Testing & Quality Gates

Use the [testing manual](TESTING-GOVERNANCE.md) for required suites, Playwright, axe-core, thresholds and release evidence. Require `npm run repo:gate`.

## 11. DevOps & Deploys

Follow the [pipeline and environment rules](DEVOPS-GOVERNANCE.md) and [release governance](RELEASE-GOVERNANCE.md) for staged promotion, RC certification, versioned rollback and sign-off.

## 12. ADRs

For architecture, schema, breaking API, authentication, payment, infrastructure or new package changes, document the decision and obtain ARB sign-off. Use the [decision routing guide](../architecture/adr/README.md) to distinguish product records from [platform ADRs](../../.agents/decisions/). Follow the [decision lifecycle](../../.agents/decisions/ADR-006-adr-decision-lifecycle.md).

## 13. Risk & Debts

- Risks: `docs/governance/risk-register.md` (RISK-001).
- Findings: `audit-reports/*` F-register; remediation waves in `docs/governance/enterprise-remediation-program.md`.

## 14. Governance Map

[AGENTS.md](../../AGENTS.md) defines authority and precedence. The [documentation hub](../README.md) indexes standards and evidence. The [agent workflow](../../.agents/workflow/AI_WORKFLOW.md) governs execution.

## 15. Troubleshooting / Snaps (wip: extended in wave)

| Symptom | Doc |
| --- | --- |
| Guard failing or suppressed | [Enforcement tiers](REPOSITORY-GOVERNANCE.md#3a-enforcement-tiers-canonical--supersedes-enforcement_hierarchymd) and current `npm run repo:gate` output |
| Build or environment issues | [Environment variables](../../ENVIRONMENT_VARIABLES.md) |
| Local mobile (Expo) | [iOS development](../local-ios-development.md) |
| Payments and webhooks | [DevOps runbooks](DEVOPS-GOVERNANCE.md) |
| OTP delivery | [Security requirements](SECURITY-GOVERNANCE.md) |
