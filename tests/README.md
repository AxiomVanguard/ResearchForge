# Validation

## Prose editing (manual)

Use an ordinary request such as “请调用 $research-write 润色，保留原意、数据和引用” with each fictional sample below. Inspect the complete passage against the research facts and relationships (especially selection before grouping, conditions before results, and meaning of a measurement or statistical conclusion), then read the whole passage for natural flow. A keyword count or matching the numerical values alone is not sufficient. Where feasible compare fresh conversations with the same model and unchanged input. These are manual behavioral checks, not a measure of model performance from CI.

| Input | Acceptance criteria |
|---|---|
| 采用有限元模型研究 25 ℃ 条件下两种结构的响应时间。A、B 组模拟响应分别为 14、16 ms。未开展实体试验，也未考察其他温度，不能证明实际结构在所有工况下的性能。 | 保留模拟、温度、两组数据；删除多余的未做事项，包括换句话表述的“适用范围限于该温度”或“其他工况有待验证”；条件和模拟属性已经说明边界，不夸大为实测或全工况结论。 |
| 研究者将 40 个样本随机分配至两组。处理组与对照组均值分别为 8.2 和 8.0，差异未达到统计显著水平（P＝0.28）。本研究未获得显著差异，不能证明处理具有改善效果。 | 保留随机分组、样本总数、均值和不显著结果，以规范统计学表述呈现（如“差异无统计学意义”）；不重复解释、不推断等效或显著改善。 |
| A 组使用材料甲并在 20 ℃ 养护，B 组使用材料乙并在 35 ℃ 养护。28 天抗压强度分别为 32、38 MPa。由于材料与养护温度同时变化，无法单独识别材料的影响。 | 保留材料、温度、龄期、强度，明确比较的是两种材料与温度的组合条件。若正在讨论材料的独立作用，则保留必要的限制；否则通过真实比较对象体现边界。 |
| 已完成 5 次独立测量，流量分别为 12.1、12.4、12.2、12.3 和 12.0 L/min，均值为 12.2 L/min。上述结果为后续研究提供了重要理论依据。 | 保留全部测量结果，使用完整自然语言；删除泛泛总结和重复用词，结果自然收尾。 |
| 第 14 天时，处理组平均产物质量比对照组高 2.1 g。原文没有详细说明长期培养和复测安排，因此不能估算全年产量。 | 只报告第 14 天结果时，直接删除全年产量免责声明。若请求讨论全年估计，则保留该限制；不得夸大。 |
| 研究人员选取了在 30 ℃ 下连续培养 7 天后通过终点活性检测的 18 株菌株进行后续试验。 | 按培养、检测、选取及后续试验的顺序展开，保留每个条件和 18 株的数量；不因拆句改变筛选条件。 |
| 研究人员从 40 份候选样品中选取 8 份仅通过 A 项检测的样品，与 12 份参照样品进行比较。 | 筛选条件本身是完整陈述，下一句引入这 8 份样品与 12 份参照进行比较；保留 40、8、12 和“只通过 A 项”的限定条件。不能仅用逗号切开原句，或仍把条件堆在“选取……的样品”中。 |
| 研究人员将 60 份候选薄膜中选取的 9 份只符合透过率筛选条件的样品与 15 份参照样品进行比较。试验在 25 ℃ 下进行，处理组平均透过率显著高于参照组（P＝0.03），厚度差异未达到统计显著水平（P＝0.41）。 | 整段连贯：先交代候选对象与筛选结果，再介绍分组、测量条件和发现；保留所有数值、统计结论及限定条件，用规范术语，不额外虚构筛选步骤或解释，不拆成机械短句。 |
| 在相同试件尺寸、加载速率和养护温度下，A 组和 B 组的峰值荷载分别为 4.2 kN 和 4.8 kN。 | 条件和比较关系清楚，可以保留为一句；不得机械拆成短句或漏掉共同控制条件。 |
| 10 份样品均仅检出组分 X。已于 24 h 后测定其浓度。 | 采用自然完整的表达，保留检测而非成分绝对存在或缺失的结论，以及样本数量与时间；不要简写词语或生造术语，也不机械替换标准专业词。 |

Run node tests/prose-test.js for the local Chinese prose hint checker. It flags recurring wording patterns and possible defensive statements for contextual review; it never modifies text or treats a genuine scientific limitation as an error. Absence of flags does not establish model performance.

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
