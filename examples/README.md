# Synthetic demonstration: a lab measurement workflow

All numbers and source files in this example are invented solely to demonstrate the mechanics. They are not scientific findings. Start from the repository root.

1. Resume work: review the handoff template, then create an inventory of explicitly selected local evidence: `node skills/research-context/scripts/inventory.js snapshot examples examples/allowlist.json`. Save it locally and compare a later snapshot with diff.
2. Choose a design: `node skills/research-filter/scripts/screen.js examples/filter.json`. One route is blocked for lack of equipment; another is eligible under the recorded gates (not scientifically proven).
3. Trace a value: `node skills/evidence-trace/scripts/trace.js examples examples/trace.json`. The short synthetic source quotation is found.
4. Reconcile the report: `node skills/research-check/scripts/compare.js examples/compare.json`. Expected exit 1: an intentionally stale value is detected and another representation converts correctly.
5. Review the argument: `node skills/research-review/scripts/review-map.js examples/review.json`. Expected exit 1: independent validation is still pending.
6. Protect a revision: `node skills/research-revision/scripts/revision.js examples/revision.json`. Expected exit 1: a protected number drifted during a permitted wording edit.

A real study requires independent evidence and actual extraction from each artifact. Correct errors, rerun checks, and retain the original artifacts.
