---
name: research-context
description: Resume, archive or hand off research across sessions and agents using current decisions, artifacts and an incremental file inventory. 研究接续、归档、跨端交接、影响范围、文件版本。Answer simple path queries directly.
---
# Research Context

Answer a status question from current evidence. Prepare a handoff for an archive request, a transfer or a material change.

1. Start with the project’s short current record and open only relevant active originals. Consult a specific historical entry only for a requested retrospective or a gap that current sources cannot resolve. Keep unrelated projects, credentials and raw chats out of scope.
2. Identify what changed since the last handoff. When the selection of approved files is stable, use [inventory guidance](references/inventory.md) and the read-only helper to compare content hashes. Read changed/new material and the relevant linked evidence; unchanged hashes allow reuse of previous verified summaries, not a presumption that scientific claims are true. A missing source invalidates checks that depend on it.
3. Resolve versions using explicit decisions and the latest user edits, including deletions and comments. Timestamps alone cannot decide. Separate active facts from candidates and open choices. Keep superseded decisions in a separate history index with replacement, reason, date and source. Do not move, overwrite or delete originals.
4. For a handoff, adapt the [handoff template](references/handoff.md). At a milestone or before interruption, record the current objective, constraints, original and working versions, checks actually run with locators, open questions and the next file or command with its success criterion. Distinguish observations from inferences.
5. To resume, verify the active baseline and open decisions, then continue the requested action. Do not revive abandoned directions or silently reinterpret a correction as a separate task. If evidence conflicts, resolve it or flag the exact unresolved conflict before dependent work.
6. Archive only in an authorized location. Compare inputs, decisions, checks and pending work before writing. If the record exists and nothing changed, leave files, timestamps and logs untouched. Otherwise back up affected records and update only changed entries and dependent links or mirrors. Keep private material local. Do not automate monitoring.

Use an existing task tracker if one is already authoritative. Evidence Loop, if installed, handles execution/acceptance loops; this skill handles continuity and inputs.
For a declared graph, use `capture-graph ROOT GRAPH` for the initial reviewed baseline. On resume run `impact ROOT GRAPH BASELINE` against the saved baseline before replacing it. Review affected locations and any additions outside the graph. See [directed impact](references/graph.md).
