# Research Mode: interrupted task demonstration

This is a **fabricated** record audit. current.csv is the source of truth (30 units), obsolete.csv is an old export (29), draft.json contains a stale value and an explicitly unresolved alternate-unit conversion. The code preserves originals and corrects only the requested value in a working copy.

~~~sh
node examples/mode/demo.js
node examples/mode/demo.js mode-output
~~~

The second command creates a new output directory with a routed plan, before/after checkpoints, comparison report, protected-item check invalidation assessment, and two offline HTML dashboards showing the before/after checkpoint. It also exercises the design matrix and writing packet, including intentionally missing run and unsupported claim. Expected nonzero findings are successful detection, not failures of the demo.

The first session's plan/checkpoint are saved; a fresh CLI process assesses them and returns only the remaining check. If the upstream baseline is invalidated, all dependent stages become stale. The source data is never overwritten. The demonstration is deterministic, not a claim of AI behavior or measured efficiency.
