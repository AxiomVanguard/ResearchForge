---
name: research-context
description: Resume or hand off a research project across sessions or agents using the latest decisions, source artifacts, and an incremental file inventory; use for research progress recovery, context compaction, and handoff, not initial literature searches. Chinese triggers include 研究接续、交接、影响范围、文件版本。
---
# Research Context

Recover the current research state from evidence, not from the most recent conversation alone. The deliverable is a small, reusable handoff and an explicit next action.

1. Establish the requested project scope and authoritative sources (latest user decisions, active manuscript, results, experiments, repository). Read the existing handoff/index first if available. Do not sweep unrelated directories, chat logs, credentials, or unpublished material.
2. Identify what changed since the last handoff. When the selection of approved files is stable, use [inventory guidance](references/inventory.md) and the read-only helper to compare content hashes. Read changed/new material and the relevant linked evidence; unchanged hashes allow reuse of previous verified summaries, not a presumption that scientific claims are true. A missing source invalidates checks that depend on it.
3. Resolve competing versions using explicit user decisions and version evidence, not modification time alone. Separate **active**, **superseded**, **candidate**, and **unknown**; require an explicit reason and source for supersession. Do not delete, move, or overwrite source artifacts.
4. Capture a compact handoff using [the handoff template](references/handoff.md). Retain persistent constraints, evidence locations, unresolved questions, next action and acceptance criterion. Put detailed results in referenced files; avoid copying entire conversations. Record observed versus inferred facts separately.
5. To resume, verify the active baseline and open decisions, then continue the requested action. Do not revive abandoned directions or silently reinterpret a correction as a separate task. If evidence conflicts, resolve it or flag the exact unresolved conflict before dependent work.
6. Store the handoff only in an authorized local/project location. Treat content as potentially confidential; do not publish it, append raw chat history, or automate monitoring by default. Update the existing handoff after meaningful changes rather than creating redundant summaries.

Use an existing task tracker if one is already authoritative. Evidence Loop, if installed, handles execution/acceptance loops; this skill handles continuity and inputs.
Use capture-graph ROOT GRAPH then impact ROOT GRAPH BASELINE with a declared graph of file and document locations. Review affected nodes before running any commands. See [directed impact](references/graph.md).
