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
- Use React Hook Form with `zodResolver` and compose fields from `@esparex/contracts`. Union constrained optional browser strings with `z.literal("")`, validate only visible step fields. For listings, `useListingImages` validates, deduplicates, compresses and uploads sequentially. Submit S3 URLs in JSON.
- Validate Express route parameters, query and body with Zod middleware, including `objectIdSchema` before queries. Enforce route permissions in middleware. Keep controllers to extraction, delegation, HTTP status and shared response envelopes. Map error codes consistently.
- Keep Mongoose models in `core/src/models` and queries and transaction sessions behind core services. Reuse core validators. Soft delete listings with `deletedAt`. Declare indexes on schemas and use backwards-compatible expand/contract changes via migrate-mongo for schema and index migrations.

- Preserve `/api/v1` compatibility, OpenAPI descriptions, field errors, 429 envelopes and existing mutation idempotency keys. Version breaking changes and verify all consumers and fixtures.
- Verify indexes and explain plans for complex reads. Check bounded pagination and test transaction failures with isolated data.

## Anti-patterns

Document owner approval in the PR before adopting Formik, Yup, Formsy, React Final Form, Joi, Superstruct, Redux Toolkit, MobX, Recoil, Zustand, Prisma, TypeORM, Sequelize, styled-components, Emotion or styled-jsx. Avoid raw database clients outside the model boundary and per-view Axios instances.

## Verification

Use Jest for core, API and mobile, Vitest for web and admin, and Playwright for user journeys.
Keep configured coverage floors. Web requires 50% statements and 40% branches, admin 30% for new logic and contracts, UI and shared 20% with schema smoke tests.

## Engineering and review

- Prefer strict TypeScript, clear names, early returns and cohesive functions. Extract responsibilities before splitting files. Use the [executable limits](../../../scripts/policy/source-limits.cjs) for every maintained file. Reject size waivers, new suppressions and nonempty hygiene baselines. Exercise the failing case and its boundary.
- Derive API types from shared schemas. Preserve input/output differences and call `Schema.parse(...)` on the server before returning schema-backed responses and validate on the client, including envelopes and pagination. Keep mapping in mappers and policy in core. Preserve intentional nulls. Use `ignoreUndefined: true` on MongoDB clients. Normalize legacy nulls for non-nullable optionals in shared persistence mappers, preserve false, zero and valid empty strings. Omit absent optional fields and explicitly unset removed database fields.
- Validate untrusted input, enforce server authorization, protect secrets and check injection, CSRF, object access and rate limits. Propagate failures through centralized error handling. Avoid unsafe casts and silent errors.
- Check query bounds, indexes, repeated requests, N+1 queries and unnecessary renders. Measure before adding caching or memoization.
