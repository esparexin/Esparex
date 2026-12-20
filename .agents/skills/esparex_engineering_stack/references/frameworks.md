# Authoritative Frameworks and Boundaries

This reference maps package boundaries and framework assignments across the Esparex monorepo.

---

## 1. Monorepo Package Layout

Use the [workspace map](../../../policy_engine/POLICY_ENGINE.json) for package paths and the [ownership registry](../../../governance/CANONICAL_OWNERSHIP_REGISTRY.json) for import boundaries. Verify both against the workspace manifests.

Web and admin use Next.js with React. Mobile uses Expo and React Native. The API runs Express and delegates business logic to framework-independent core services. Contracts own schemas and DTOs. Shared owns reusable utilities and formatters. The UI and mobile UI packages own platform primitives and consume design tokens.

## 2. Dependency Direction Boundaries

To maintain modularity and compile successfully, dependency boundaries must follow this single direction:

```text
Apps (web / admin / mobile) ──> Backend API ──> Core Services ──> Contracts
```

### Invariant Rules
- **No Upstream Imports**: Imports from `apps/` or `backend/` into `core/` or `shared/` are strictly prohibited.
- **Shared Layer Isolation**: `@esparex/shared` must not import anything from `core/` or the apps. Consume contract schemas without duplicating them.
- **Framework Independence**: The `core` package must remain framework-independent. Banish Express request/response types or any HTTP-specific modules from `core/src/services`.
