# ADR-002: Knowledge Creation Rule

**Date:** 2026-07-12  
**Status:** Accepted

## Context
AI agents tend to generate excessive "planning," "scratch," and "audit" markdown files during execution. If left unchecked, the repository fills with dead-weight documentation that quickly goes stale and degrades search/context quality.

## Decision
The original governance established **Knowledge Creation Rules** and **Skill Creation Rules**. The active requirements are owned by [`AGENTS.md`](../../AGENTS.md), [Workflow Phase 15](../workflow/AI_WORKFLOW.md#phase-15--repository-hygiene-validation), and the [creation rules](../README.md#creation-rules).
- New knowledge files can only be created if they are reusable across multiple tasks and contain concrete implementation details.

## Consequences
- **Positive:** Prevents unstructured documentation dumps and keeps the architecture lean.
- **Negative:** Requires strict human enforcement and periodic Architecture Health audits to delete unauthorized files.
