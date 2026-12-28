# Research Mode plan and checkpoint

Run the standalone script in the installed skill's scripts directory or use the repository launcher:

~~~sh
node toolbox.js mode list
node toolbox.js mode plan task.json > plan.json
node toolbox.js mode assess plan.json checkpoint.json
~~~

Task example:
~~~json
{"taskId":"synthetic-audit","workflow":"results-audit","goal":"Correct a stale report value","constraints":["Do not modify the source data"],"acceptance":[{"id":"correct-value","description":"Report value agrees with the canonical data"}],"availableSkills":["research-context","evidence-trace","research-check","research-review"]}
~~~

- Workflow must match the catalog ID. The agent, not the CLI, interprets natural language.
- Constraints are exact nonempty strings; acceptance needs unique IDs and observable descriptions. Available skills are optional; omit them to mark availability unknown. Unavailable skills are marked manual-fallback, not skipped.
- Plan ID is a hash of the plan data, excluding the ID itself. It detects accidental changes, not malicious edits or scientific truth. If the user changes accepted scope, create a new explicit plan; do not silently reuse the old checkpoint.

A checkpoint records the same plan ID, supplied step records, check results, and overall acceptance. Omitted steps start pending.

~~~json
{
  "planId":"COPY_ACTUAL_PLAN_ID",
  "steps":[{"id":"scope","status":"done","checks":[{"id":"active-baseline","result":"pass","locator":"inventory.json#canonical"},{"id":"coverage-scope","result":"pass","locator":"scope.md"}]}],
  "invalidated":[],
  "acceptance":[{"id":"correct-value","result":"unknown","note":"Correction not yet verified"}]
}
~~~

Step status is pending, running, done, blocked or failed. Blocked/failed requires a reason. Check results: pass/fail with an evidence locator, unknown with a reason. An evidence locator is a pointer, not independent proof. Done is accepted only when every declared check is pass and every dependency verified. A later step cannot bypass a pending prerequisite.

After source changes, put affected step IDs in invalidated with a reason, e.g. {"id":"check","reason":"Canonical result regenerated"}. All downstream steps become stale, even if previously done. Use ready to find recheckable steps (no unverified dependencies). To safely create a new checkpoint after a change, run the invalidate command with a JSON changes array of {id,reason} records. It preserves unaffected records, explicitly clears affected step checks and overall acceptance, and appends the impact to invalidationHistory. Save to a NEW checkpoint file. Do not redirect to the input file. Then reassess and execute only ready work. Use `node toolbox.js mode report plan.json checkpoint.json > checkpoint.html` to render a local offline, expandable status report, including recorded evidence and pending checks. Rendering returns 0 once generated even if the task is incomplete. The HTML may contain private task details; never publish it automatically. The helper never modifies the checkpoint or runs the commands/skills. It only assesses declared structure and reports ready, blocked, stale and completed steps. Exit 0 structurally complete, 1 incomplete, 2 invalid input. Evidence verification remains the agent's responsibility.

~~~sh
node toolbox.js mode invalidate plan.json checkpoint.json changes.json > next-checkpoint.json
node toolbox.js mode assess plan.json next-checkpoint.json
~~~
