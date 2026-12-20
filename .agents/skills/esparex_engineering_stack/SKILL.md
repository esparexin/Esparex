---
name: esparex_engineering_stack
description: Use for Esparex implementation, debugging, refactoring and review. Covers architecture, contracts, TypeScript quality, performance, security and testing.
---

# Esparex Engineering Stack Skill

Use this checklist for the affected workspaces. Follow [AGENTS.md](../../../AGENTS.md), the [ownership registry](../../governance/CANONICAL_OWNERSHIP_REGISTRY.json) and [policy engine](../../policy_engine/POLICY_ENGINE.json). Apply the [UI skill](../esparex-ui-ux/SKILL.md) to interface work.

## Workspace checklist

- Resolve versions from .nvmrc, npm workspace manifests and package-lock.json. Use npm from the root with `-w` for scoped commands. Respect root build order, TypeScript project boundaries, ESLint and formatting configuration. Dependency upgrades and migrations require separate authorization.
- Keep shared utilities independent of core. Keep core independent of applications and HTTP. Use package exports and the existing domain entry points.
- In Next.js prefer Server Components. Add `'use client'` for client hooks, events or browser APIs. Use Tailwind for layouts, CSS Modules for custom web styling and Tailwind alone for Admin.
- Keep visual state local or in React Context. Use TanStack Query and the consolidated API client for server state. For example, share one `useHeaderSearch` query and pagination state across header widths.
- Use React Hook Form with `zodResolver` and compose fields from `@esparex/contracts`. Check optional empty strings, validate only visible step fields and focus the first error. For listings, `useListingImages` validates, deduplicates, compresses and uploads sequentially. Submit S3 URLs in JSON.
- Validate Express route parameters, query and body with Zod middleware, including `objectIdSchema` before queries. Keep controllers to extraction, authorization, delegation, HTTP status and shared response envelopes. Map error codes consistently.
- Keep Mongoose models in `core/src/models` and queries and transaction sessions behind core services. Reuse core validators. Soft delete listings with `deletedAt`. Declare indexes on schemas and use backwards-compatible expand/contract changes via migrate-mongo for schema and index migrations.

## Anti-patterns

Require an approved ADR or project exception before adopting Formik, Yup, Formsy, React Final Form, Joi, Superstruct, Redux Toolkit, MobX, Recoil, Zustand, Prisma, TypeORM, Sequelize, styled-components, Emotion or styled-jsx. Avoid raw database clients outside the model boundary and per-view Axios instances.

## Verification

Run scoped Jest (core, API, mobile), Vitest (web, admin) and Playwright workflows as applicable. Check [coverage thresholds](../../../docs/governance/TESTING-GOVERNANCE.md#2-coverage-thresholds) and contract compatibility. Add no CI skips. Run lint, type checks, tests, production build and `npm run repo:gate` per workflow.

## Engineering and review

- Follow [workflow discovery and verification](../../workflow/AI_WORKFLOW.md). Trace owners, callers, tests and compatibility before changing a boundary. Reuse existing implementations.
- Prefer strict TypeScript, clear names, early returns and cohesive functions. Extract responsibilities before splitting files. Use the [executable limits](../../../scripts/policy/source-limits.cjs) and existing ratchets.
- Derive API types from shared schemas. Preserve input/output differences and parse schema-backed responses on the server, including envelopes and pagination. Keep mapping in mappers and policy in core. Preserve nullable values and valid falsy inputs. Omit absent optional fields and explicitly unset removed database fields.
- Validate untrusted input, enforce server authorization, protect secrets and check injection, CSRF, object access and rate limits. Propagate failures through centralized error handling. Avoid unsafe casts and silent errors.
- Check query bounds, indexes, repeated requests, N+1 queries and unnecessary renders. Measure before adding caching or memoization.
- Before each commit inspect every staged change and its consumers for duplicated logic, hardcoded policy, placeholders, dead paths, unused symbols, stale references, unnecessary wrappers and architecture drift. Preserve required fixtures and compatibility. Run relevant regression, security and governance checks. Report evidence, remaining risks and unverified behavior.
