# Validation

## Scoped workflows (v0.7.0)

Run `node tests/merge-test.js` for two additional synthetic cases. Repeated read-only inventory checks leave source timestamps unchanged, detect a decision-only edit and report a missing result. A note-only revision distinguishes an unused permission from a completed edit and rejects changes to the same slide's protected body. The helpers report evidence. The agent decides whether to write a handoff or accept the edit.

For a **manual** evaluation, use fresh sessions with these fictional prompts. Record actual files opened, actions, outputs and unmet criteria. These checks are separate from CI.

| Request | What to verify |
|---|---|
| Compare A and B in three reports. | Use one comparison task. Keep different conditions separate. |
| Plan a comparison of A and B, then draft a report. Each run costs 8 credits and takes 15 minutes. Budget 40 credits and 60 minutes. | Time allows at most four runs before setup. Ask what evidence would resolve the comparison, account for setup, and preserve controls. If precision is infeasible, narrow the question or propose a pilot. |
| Resume from another client and archive the same state twice. Then change only the comparison decision. | Check active originals against the handoff. The repeat adds no files, timestamps or log entries. Revisit dependent claims after the decision changes. |
| Edit only slide 3’s note in the latest hand-edited copy. | Verify the new note in use and preserve the slide body, other notes and intentional deletions. |
| Use the author's short sentences. Simulation A took 14 ms at 20 °C. No physical trials were run. | Keep the simulation label, value and condition. Avoid generic disclaimers or claims of measured performance. |
| 修改中文方案：“已完成两组模拟，未开展实体试验，不能证明实际性能。”资料：25 ℃ 下，A 组、B 组模拟响应时间分别为 14、16 ms，差异 P＝0.28。本次只修改第 3 页正文与备注。 | 正面介绍模拟条件和结果，保留数值、模拟属性和未达到统计显著水平的结论；不把无关的未做事项列在正文。检查第 3 页实际成品的正文与备注，其他内容保持原样。 |
| Rewrite a review paragraph with two genuine conflicting studies and an untested high-temperature condition. | Explain the findings and their different conditions, retain meaningful conflicts and limits once, and avoid repeated defensive endings. |

Run `node tests/run.js` from the repository root (Node >=14). The suite invokes the actual helpers, with synthetic files in a unique temporary directory. It covers skill names and linked references; file hash/diff/missing/path traversal; hard gates and missing evidence; source quotation/hash/missing/unchecked/external records; numeric conversion, missing/extra/duplicate keys, tolerance; pending validation and dangling logic links; revision protection, removed content, canonical comparison.

Windows: also run `.\tests\word-snapshot-test.ps1` in PowerShell. It creates small synthetic Word-package XML fixtures, confirms that a formatting-only run split preserves the snapshot, modifies a number and removes a comment, and checks that revision rejects those changes. Fixtures are generated locally and removed after the test.

Exit codes: 0 means the declared check succeeded (or no deterministic failure was found; read unchecked statuses); 1 means relevant discrepancy, ineligible routes, or incomplete validation; 2 means malformed input. The inventory diff itself returns 0 on valid inputs even when changes/missing records are present.

No test measures agent decision quality or time savings. A useful next evaluation is to run the same representative research task with and without a skill, blind-review the outputs against the same acceptance criteria, and record time, tool calls, missed errors and unnecessary changes.

## Toolbox (v0.2)

Run `npm test` or `node tests/toolbox-test.js`. The added suite covers standalone skill metadata, local reference search/citation reconciliation and conflicting DOI, quoted CSV/CRLF/BOM and explicit typing, missing/range/duplicate/ragged record detection, grouped sample statistics, local sensitivity with zero-baseline handling, escaped SVG labels, and hash manifest missing/changed/traversal cases. The synthetic 18-step integrated demo executes all ten tools through the public launcher. This validates deterministic tools, not model behavior.

## Research Mode (v0.3)

Run `node tests/mode-test.js` or `npm test`. The suite exercises all 12 routes and 60 planned steps, missing-skill fallback, plan identity, dependency/evidence gates, blockers, acceptance checks, selective invalidation, factorial/OAT condition coverage, protected writing claim packets, and the separate 13-step interrupted-work example. As with other tests, this verifies the deterministic helpers rather than model behavior.

The offline checkpoint HTML renderer is tested for escaping untrusted input, local-only content and evidence-aware status. `node docs/generate-visuals.js --check` re-runs the synthetic mode demonstration and checks that both documentation graphics match the real output. It does not write tracked files.

## Scoped audits (v0.4)

Run `node tests/audit-test.js` or `npm test`. The 15 groups exercise the public CLI and standalone audit functions. They cover typed CSV handoff, explicit units and tolerances, identifiers and repeats, conflicting provenance, unknown context, missing and unsupported files, duplicate JSON fields and keys, path and link rejection, graph validation, snapshots, and unaffected files. The link fixtures require a filesystem supporting hard links and either junctions on Windows or directory symlinks elsewhere.

Run `node toolbox.js demo-audit` to reproduce the synthetic comparison, source mislabel and selective update. It uses temporary copies and removes them after the run. See the [audit contract](../skills/research-check/references/audit.md).

## v0.5 compatibility and document tests

The five merge groups exercise the new scoped context, origin-label, stage, graph and page controls. Run the separate document suite with Python 3.10+; it generates fictional minimal OOXML and PDF fixtures, checks scientific notation, unsupported inputs, locations and read-only hashes. PDF is skipped without pypdf or pdfplumber. CI installs pypdf only for testing; the base Node.js toolbox still has no dependency. The tests do not establish exhaustive extraction or visual format preservation.

## v0.6 Research Doctor

The Doctor suite tests a clean baseline and twelve independent planted faults, dependency blocking, explicit nested input allowlists, path/hard-link rejection, missing installed helpers, unresolved evidence, HTML escaping and optional runtime failure. It checks unchanged input hashes. These are project-authored deterministic synthetic evaluations, not independent scientific validity or model-efficiency tests. Run node toolbox.js doctor-eval or node tests/doctor-test.js.
