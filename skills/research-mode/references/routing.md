# Choose a research playbook

| Workflow ID | Use when | Main deliverable |
|---|---|---|
| question-selection | Need a defensible new research direction | Evidence-backed decision and minimum test |
| literature-review | Review, screen, synthesize studies | Citation corpus and traceable synthesis |
| parameter-sourcing | Determine model/experiment inputs | Parameter provenance table |
| experiment-design | Plan test cases, controls and replicates | Design matrix and validation criteria |
| data-validation | Validate raw or exported data | Data audit and separate typed output |
| analysis-and-figure | Analyze measurements and present results | Analysis report, figure, consistency check |
| model-validation | Compare predictions with a benchmark | Validation report with agreed metric |
| manuscript | Draft a section or paper from actual results | Supported manuscript draft |
| revision | Apply feedback without unrelated changes | Checked revised artifact |
| results-audit | Find inconsistent values/provenance | Discrepancy and disposition register |
| resume | Recover interrupted work | Current state, remaining steps, original acceptance |
| reproducibility | Record/verify selected run inputs and outputs | Run manifest and handoff |

Choose by requested outcome, not keyword count. Ask for clarification only where a materially different analysis is possible and cannot be inferred safely. An unavailable skill does not eliminate a required check. Use manual/domain-specific fallback, clearly mark unverified outcomes, and retain existing user constraints. For a continued task, preserve the original plan unless the user actually changed scope; the resume playbook is a wrapper around the unfinished original task, not a recursive invocation.

The catalog defines 12 workflows. Each step has a goal, recommended skill, expected artifact, dependencies and explicit checks. The helper does not classify free text: the agent selects the workflow ID based on the natural-language goal.
