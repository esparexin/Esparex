---
name: skill-orchestrator
description: Master AI Skill Orchestrator for Esparex monorepo. Classifies tasks, selects specialized skills, enforces skill execution order, and validates quality gates before any implementation.
---

# Esparex AI Skill Orchestrator

> Authority: classifier only. Lifecycle owned by `.agents/workflow/AI_WORKFLOW.md`
> (Phases 2.5/8). Data owned by `.agents/policy_engine/POLICY_ENGINE.json`.
> This file never dictates context injection directly.

Classify each coding request before implementation. Identify affected packages, domains, owners and risks from live evidence. Combine applicable rows. The [workflow](../../workflow/AI_WORKFLOW.md#phase-25--skill-resolution) owns selection, reporting, approvals, execution order and retries.

## Skill Selection Matrix

Use [code-quality](../code-quality/SKILL.md) for implementation and review and [engineering stack](../esparex_engineering_stack/SKILL.md) for framework boundaries. Apply these checks in addition to mandatory gates.

| Intent | Required review and evidence |
| --- | --- |
| Feature | Architecture, security, affected frontend or backend, unit and integration tests, architecture and dependency guards, PR review |
| Bug fix | Root cause, security, regression test and monorepo verification |
| Refactor | Architecture, dependency analysis, compatibility shims, backward compatibility checks and tests |
| Code review | Architecture, security, quality, performance, tests and documentation |
| CodeQL or security alert | Root cause, database and input validation including ObjectId, equality checks and text sanitization, regression evidence |
| Lint error | Formatting, quality, TypeScript and lint verification |
| Build error | Dependencies, architecture, type-check and build |
| TypeScript error | Type safety, dependencies and type-check |
| Performance | Query plans, caching, architecture, measurements and tests |
| UI implementation or review | [Esparex UI/UX](../esparex-ui-ux/SKILL.md), framework boundaries, WCAG 2.2 AA, responsive single instance, typography guard and affected frontend tests |
| Security review | OWASP, input validation, authentication and session handling, CodeQL and tests |
| Database | Design, ports and adapters, migrations, performance and verification |

## Verification

Apply the [pre-implementation gate](../../workflow/AI_WORKFLOW.md#phase-11--pre-implementation-quality-validation) and workflow Phases 12–16. Preserve extract-before-split, dependency boundaries, import hygiene and symbol ownership. AGENTS.md §19 controls UI precedence.

Before push or PR require fresh duplicate, design-token and PR quality checks, all workspace type checks, tests and builds, and every registered repo:gate check passing with 100% health. Reuse identical evidence on the same revision where permitted. Never omit required jobs.
