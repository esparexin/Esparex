---
name: esparex_engineering_stack
description: Use for Esparex implementation, debugging, refactoring and review. Covers architecture, contracts, TypeScript quality, performance, security and testing.
---

# Esparex Engineering Stack Skill

## Purpose
This skill establishes the authoritative engineering contract, library limits, and runtime expectations for the Esparex monorepo. It ensures that all code alterations maintain framework consistency, avoid architectural drift, and follow approved implementation patterns.

## Scope & Responsibility
- **Owns**:
  - Approved framework configurations and workspace assignments.
  - Allowed and prohibited third-party package matrices.
  - Canonical code execution flows (Form → RHF → Shared Zod → API → Core Service → DB).
  - Environment-specific linting, compiling, and testing tooling constraints.
- **Does NOT Own**:
  - General workspace governance (owned by [`AGENTS.md`](../../../AGENTS.md)).
  - Form UI accessibility, CSS transitions, responsive spacing (handled by `esparex-ui-ux` skill).
  - API security session policies or routing guards (handled by Security Governance).
  - General step-by-step AI workflows (handled by `AI_WORKFLOW.md`).
  - Infrastructure, pipelines, and server provisioning actions.

---

## Directives
For each affected workspace, read only applicable sections.
1. Resolve the specific workspace boundaries by loading [frameworks.md](references/frameworks.md).
2. Validate that the proposed library or API client is not banned in [prohibited.md](references/prohibited.md).
3. Follow the canonical execution steps defined in [patterns.md](references/patterns.md).
4. Verify conformity using the validation checklists in [checklists/](checklists/).

## Engineering and review

- Follow [workflow discovery and verification](../../workflow/AI_WORKFLOW.md). Trace owners, callers, tests and compatibility before changing a boundary. Reuse existing implementations.
- Prefer strict TypeScript, clear names, early returns and cohesive functions. Extract responsibilities before splitting files. Use the [executable limits](../../../scripts/policy/source-limits.cjs) and existing ratchets.
- Derive API types from shared schemas. Preserve input/output differences and parse schema-backed responses on the server, including envelopes and pagination. Keep mapping in mappers and policy in core. Preserve nullable values and valid falsy inputs. Omit absent optional fields and explicitly unset removed database fields.
- Validate untrusted input, enforce server authorization, protect secrets and check injection, CSRF, object access and rate limits. Propagate failures through centralized error handling. Avoid unsafe casts and silent errors.
- Check query bounds, indexes, repeated requests, N+1 queries and unnecessary renders. Measure before adding caching or memoization.
- Before each commit inspect every staged change and its consumers for duplicated logic, hardcoded policy, placeholders, dead paths, unused symbols, stale references, unnecessary wrappers and architecture drift. Preserve required fixtures and compatibility. Run relevant regression, security and governance checks. Report evidence, remaining risks and unverified behavior.
