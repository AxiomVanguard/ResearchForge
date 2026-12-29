---
name: research-mode
description: Orchestrate multi-stage research tasks across evidence gathering, study design, data validation, analysis, writing, verification and resumable handoffs; choose a suitable playbook, route to available specialist skills, and track observable completion criteria. Use for complex end-to-end research, not routine single-step requests. Chinese triggers include 复杂科研任务、阶段计划、中断恢复。
---
# Research Mode

A coordinator for a research task, not a new scientific method or an autonomous scheduler. Use the smallest applicable workflow and keep the user's requested scope.

1. Establish the current goal, requested deliverables, constraints, source baseline, authorized actions and observable acceptance conditions. On interruptions, recover the active decisions and verify source changes before redoing work. Preserve unresolved conditions and rejected routes.
2. Choose the closest playbook using [routing guide](references/routing.md). Read only that workflow in [playbook catalog](references/playbooks.json) (or use the helper to emit its plan). For an ordinary one-step request, use the relevant specialist directly instead of adding coordination overhead. If the goal spans workflows, treat the others as scoped follow-up stages; do not claim coverage of an omitted step.
3. Build a task plan from the actual user goal rather than inventing requirements. Route each step to its listed skill if available; otherwise use an appropriate authorized specialist tool or the stated action manually. The list is recommendations, not an assumption of installed tooling. Do not force subagents, network use, long experiments, purchases, or external publication.
4. Apply the [research principles](references/principles.md). Work from real artifacts, retain baselines, compare equivalent cases, verify evidence applicability, and separate failed/unknown checks from passed ones. For the same task, preserve explicit new constraints when resuming.
5. For long tasks, retain a plan and checkpoint using [state contract](references/state.md). The local helper assesses declared evidence and identifies ready, blocked and invalidated steps. Confirm evidence against its actual source, not a check box. If a dependency changed, use the invalidate command to generate a fresh checkpoint that clears impacted evidence/acceptance, then rerun only affected checks. Do not reset the task silently.
6. Finish with verified deliverables, the checks actually performed (with locators), limitations, and explicit next steps for unresolved issues. Never announce success solely because the checklist structurally passes.

If Evidence Loop is installed, it can help execute and verify a selected step; it is optional. Research Mode itself does not execute commands from a plan, resume old chats, bypass quota/permissions, or guarantee invocation.

## Research Doctor

When the user needs an audit of several deliverables before submission or after changes, use the [Research Doctor contract](references/doctor.md). Prepare a user-reviewed, explicitly scoped plan. Run node scripts/doctor.js run ROOT PLAN.json and review its JSON or HTML report. The fixed registry integrates installed specialist helpers and exposes blocked prerequisites; it never runs arbitrary commands from the plan. Missing evidence, incomplete coverage, or scientific uncertainty stay unresolved. Inspect actual sources and ask for human judgment when necessary.
