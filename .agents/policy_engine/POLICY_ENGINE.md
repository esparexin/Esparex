---
id: policy-engine
owner: policy_engine
type: policy_engine
version: 1.0
last_updated: 2026-07-12
depends_on: []
loads_when: ["*"]
status: active
confidence: stable
reviewed_on: 2026-07-12
review_frequency: quarterly
replaces: []
supersedes: []
tags: []
category: architecture
---
# The Policy Engine

> Authority: data map only. Lifecycle owned by `.agents/workflow/AI_WORKFLOW.md`
> (Phases 2.5/8); classification owned by `.agents/skills/skill-orchestrator/SKILL.md`.
> This module maps intent to skills/rules/verification; it never owns execution order.

This module determines exactly what engineering knowledge to load for a given task. It is the data map consulted during AI_WORKFLOW Phases 2.5/8 to dictate context injection.

## Responsibility
The Resolver maps the user's intent to specific rules, skills, and verification modules. It prevents context bloat by ensuring that the AI never loads knowledge irrelevant to the current task.

## Inputs
Before resolution begins, the AI must collect:
1. **Task**: The user's explicit request.
2. **Repository Discovery**: The results of inspecting the live codebase to determine the actual stack in use.
3. **Project Context**: Relevant business boundaries.
4. **Change Type**: Categorization of the change (e.g., UI, Database, API, CI, Security).

## Outputs
[`POLICY_ENGINE.json`](POLICY_ENGINE.json) owns workspace and risk mappings,
change rules, verification profiles, `verification_matrix`, and
`scope_contract`. The
[Skill Orchestrator](../skills/skill-orchestrator/SKILL.md) classifies the task.
The [AI Workflow](../workflow/AI_WORKFLOW.md) owns skill resolution, policy
application, and verification in Phases 2.5, 8, and 16.

## Execution
In Phase 8, apply `resolution` and `change_rules` to live paths, workspace
IDs and task classification. Apply profile inheritance and retain all checks
for mixed scopes. Resolve skills in Workflow Phase 2.5 and obtain canonical
rules from the relevant owner sections. Apply the fallback when scope or
ownership remains uncertain.
