---
name: research-mode
description: Coordinate dependent research stages, choose playbooks and track evidence for resumable work. Use for multi-stage research and interrupted workflows. 复杂科研任务、阶段计划、中断恢复。单项核对即使涉及多份文件，也直接用对应技能。
---
# Research Mode

A coordinator for a research task, not a new scientific method or an autonomous scheduler. Use the smallest applicable workflow and keep the user's requested scope.

For one task, such as checking the same result across many files, use the specialist directly. Coordinate only when stages depend on one another.

1. State the research question, the decision the research should inform, the comparison and baseline, and how each dataset will be used (for example, calibration or independent validation). Define what observation would answer the question, including a negative result, and when to stop for insufficient evidence or resources. Retain requested outputs, constraints and authorization. On resume, check active decisions, open conditions and changed inputs first. Respect prior exclusions.
2. Choose the closest playbook using [routing guide](references/routing.md). Read only that workflow in [playbook catalog](references/playbooks.json) (or use the helper to emit its plan). If the goal spans workflows, treat the others as scoped follow-up stages; do not claim coverage of an omitted step.
3. Treat the catalog as guidance. Open a specialist only when its work is needed. Reuse source locations, snapshots and verified results across steps. If a specialist is unavailable, use an authorized equivalent or record the gap. Do not force subagents, network use, long experiments, purchases, or external publication.
4. Apply the [research principles](references/principles.md). Work from real artifacts, retain baselines, compare equivalent cases, verify evidence applicability, and separate failed/unknown checks from passed ones. For the same task, preserve explicit new constraints when resuming.
5. For long tasks, retain a plan and checkpoint using [state contract](references/state.md). The local helper assesses declared evidence and identifies ready, blocked and invalidated steps. Confirm evidence against its actual source, not a check box. If a dependency changed, use the invalidate command to generate a fresh checkpoint that clears impacted evidence/acceptance, then rerun only affected checks. Do not reset the task silently.
6. Test the final output in the intended order of use. Address issues that could change the conclusion, block use or violate a requirement first. Weigh optional refinements against cost and regression risk. Stop when the agreed checks pass or a real limit is reached. Report verified outputs, evidence locations and any open criterion with its next action.

Research Mode coordinates stages. For complex delivery, an optional Evidence Loop review can reuse the same criteria and evidence to challenge the result and check remaining gaps. Avoid a second planning or verification pass over unchanged work. Research Mode does not execute commands from a plan, resume old chats, bypass quota/permissions, or guarantee invocation.

## Research Doctor

When the user needs an audit of several deliverables before submission or after changes, use the [Research Doctor contract](references/doctor.md). Prepare a user-reviewed, explicitly scoped plan. Run node scripts/doctor.js run ROOT PLAN.json and review its JSON or HTML report. The fixed registry integrates installed specialist helpers and exposes blocked prerequisites; it never runs arbitrary commands from the plan. Missing evidence, incomplete coverage, or scientific uncertainty stay unresolved. Inspect actual sources and ask for human judgment when necessary.
