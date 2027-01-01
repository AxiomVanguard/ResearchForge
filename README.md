# ResearchForge

![ResearchForge | Evidence-first research workflows](docs/assets/researchforge-banner.png)

[![Release](https://img.shields.io/github/v/release/AxiomVanguard/ResearchForge?color=176B87&label=release)](https://github.com/AxiomVanguard/ResearchForge/releases/latest) [![CI](https://github.com/AxiomVanguard/ResearchForge/actions/workflows/validate.yml/badge.svg?branch=main)](https://github.com/AxiomVanguard/ResearchForge/actions/workflows/validate.yml) [![Skills](https://img.shields.io/badge/skills-13-237f7c)](skills/) [![Playbooks](https://img.shields.io/badge/playbooks-12-375e97)](skills/research-mode/references/routing.md) [![Node](https://img.shields.io/badge/Node.js-14%2B-397a3b)](package.json) [![License](https://img.shields.io/badge/license-MIT-7f64a5)](LICENSE) [![Local-first](https://img.shields.io/badge/local--first-no%20API%20key-157a76)](skills/research-mode/references/doctor.md)

**Turn an AI-assisted research workflow into a traceable, verifiable process.** ResearchForge combines independent Agent Skills, resumable research playbooks and executable quality gates, from the first research question to the final report.

[Quick start](#quick-start) · [Research Doctor](#research-doctor) · [Skill catalog](#explore-the-13-skills) · [Install](#install-codex-skills) · [Validation](tests/README.md) · [Changelog](CHANGELOG.md) · [中文](README.zh-CN.md)

**Product film (64s, Chinese):** [Watch / download MP4](https://github.com/AxiomVanguard/ResearchForge/releases/download/v0.6.0/ResearchForge_v0.6_Product_Film_CN.mp4). Motion graphics introduce all 13 skills and Research Doctor; all illustrations are conceptual.

## Why ResearchForge?

| Plan with evidence | Catch discrepancies | Resume and reproduce |
|---|---|---|
| Break a research objective into reviewable steps, with explicit evidence and acceptance criteria. | Audit reported values, citations, sample identifiers and document changes against reviewed inputs. | Save verified checkpoints, detect changed inputs and revisit only affected downstream work. |

**Two complementary layers:** use Agent Skills to guide Codex through research tasks; use deterministic local tools to check concrete artifacts. Research Doctor coordinates eleven fixed check adapters in a single read-only audit.

## Quick start

**Choose the scope first.** To compare a result across several reports, use `research-check` directly. To edit one speaker note, use `research-revision` on the latest copy and verify the note in presenter view. Use `research-mode` for dependent stages, such as designing a comparison and writing up the results. Define the baseline, purpose of each dataset and stopping criteria before collecting more data.

In v0.7.0, design guidance weighs added conditions against cost and time. Writing follows the author's style while preserving technical meaning and uncertainty. v0.7.2 organizes writing and scoped revisions around substantive facts, fresh paragraph composition, and independent content and language review, with an optional local Chinese prose hint checker. For handoffs, review current sources first and leave unchanged records alone. See the [synthetic cases and manual checks](tests/README.md#scoped-workflows-v070).

**Try it without installing any skills.** Download the [latest release](https://github.com/AxiomVanguard/ResearchForge/releases/latest) or clone the repository, and run with Node.js 14+:

```sh
node toolbox.js doctor-demo doctor-demo-output
```

Open the two generated HTML reports. No model, API key or npm dependencies are needed for this demo.

For agent-guided research, [install the skills](#install-codex-skills), then ask Codex:

> Use $research-mode to plan this research task, check the evidence and preserve verified checkpoints. Use Research Doctor to audit the approved files before I finalize the report.

## Research Doctor

![Two synthetic research-quality reports](docs/assets/doctor.svg)

Compare the generated **clean-report.html** and **faulty-report.html**. The original fictional color-sensor study has ten declared gates; four seeded problems affect only their respective gates. The report exposes exact findings and blocked prerequisites rather than producing a misleading overall score.

    node toolbox.js doctor list
    node toolbox.js doctor run ROOT doctor.json
    node toolbox.js doctor-eval

The Doctor runs eleven fixed local adapters: numerical/linked record checks, data, evidence, literature, review, revision, reproduction, design, writing, and optional Python extraction. Use a user-reviewed allowlist and explicit plan. No arbitrary commands, directory crawling, data upload or changes to original inputs. The synthetic fault-isolation evaluation exercises twelve independently planted faults and checks unaffected gates too. It is not a model-performance benchmark. See the [Doctor contract and limits](skills/research-mode/references/doctor.md).

## Research Mode: one entry point for complex research

Instead of choosing skills one by one, use `$research-mode` with a goal, allowed scope and observable acceptance conditions. The coordinator chooses among **12 research playbooks with 60 specific steps**, from question selection to writing and reproducibility, and follows 12 documented operating principles. Each route recommends the appropriate installed skill or a manual/domain-specific fallback. It does not impose extra tasks or execute external actions without authorization.

The offline planner receives a selected workflow ID and emits a plan with explicit dependencies, evidence checks and user acceptance criteria. Checkpoints retain verified stages so a new session can resume pending work. If an upstream input changes, the invalidate command clears only affected downstream checks; untouched steps remain reusable.

~~~sh
node toolbox.js mode list
node examples/mode/demo.js mode-output
~~~

![Actual synthetic CLI recovery result](docs/assets/mode-demo.svg)

The synthetic [interruption recovery demo](examples/mode/README.md) exercises the plan/checkpoint, corrects only a stale report value, preserves an unresolved conversion note and detects downstream invalidation. It also demonstrates experimental design matrix coverage and writing-packet claim holds. This is a deterministic process simulation, not an AI behavior benchmark. Open the generated **dashboard-before.html** and **dashboard-after.html** for interactive, offline checkpoint reports. You can render your own authorized local checkpoint with `node toolbox.js mode report plan.json checkpoint.json > checkpoint.html`. Its evidence locations are local; do not upload private reports.

![ResearchForge modular architecture](docs/assets/researchforge.svg)

## Run individual tools

Clone/download the repository; install Node.js 14+ if needed. No npm install, package dependencies, API keys, or network access required for local commands.

```sh
node toolbox.js help
node toolbox.js demo
```

To retain real outputs (JSON audit reports and an SVG figure), supply a new directory that does not yet exist:

```sh
node toolbox.js demo demo-output
```

The synthetic case exercises all ten tools, catches an unresolved citation, invalid/duplicate data, a stale manuscript value, pending validation and changed output bytes. Every expected finding is tested. See the [walkthrough](examples/toolbox/README.md) for specific commands, inputs and outputs.

## Audit linked documents

~~~sh
node toolbox.js demo-audit
node toolbox.js audit find examples/audit search.json
node toolbox.js audit run examples/audit plan.json
~~~

The [fictional beacon example](examples/audit/plan.json) checks six reported values against five source records. Four readings come from two sample IDs across three sample–stage pairs. The demo detects a simulated value presented as measured, changes a source in a temporary copy and lists the two documents to review. A separate forecast remains outside the affected list.

Use `find` with a reviewed list of local UTF-8 files. It reports literal hit locations only. Use `run` for JSON records or explicitly marked lines in Markdown and TXT documents. It checks context and origin before numeric comparison. Supply a prior report as a third argument after ROOT and PLAN to see file changes and downstream impact. Read the [input contract and limits](skills/research-check/references/audit.md) before selecting files. The tool flags unsupported formats including PDF, DOCX and PPTX. Review prose, figures, source authenticity and experimental independence separately.

## Extract and compare documents

The optional Python 3.10+ helpers add candidate extraction from DOCX, PPTX, XLSX, PDF text, HTML and CSV, plus object snapshots for scoped DOCX/PPTX revisions. PDF needs pypdf or pdfplumber installed locally; no OCR or formula evaluation. Configure RESEARCHFORGE_PYTHON if needed. Scientific notation is supported. Use a reviewed file list and regex recipe, and check the actual excerpts.

    node toolbox.js extract scan ROOT "pulse|duration" note.docx report.pptx
    node toolbox.js doc-snapshot before.pptx

See [extraction limits](skills/research-check/references/documents.md) and [snapshot limits](skills/research-revision/references/documents.md). check supports context comparison; data has optional [source labels](skills/research-data/references/provenance.md), design steps counts [specimen IDs and stages](skills/research-design/references/steps.md), and context impact uses [declared graph edges](skills/research-context/references/graph.md). The v0.4 audit is retained. These checks do not prove a sample's independence or an origin label's authenticity.

## Explore the 13 skills

| Module | Skill | Executable command / output |
|---|---|---|
| Coordination | [Research Mode](skills/research-mode/SKILL.md) | `mode` — route the task, plan gates, resume and invalidate affected work |
| Research planning | [Research Design](skills/research-design/SKILL.md) | `design` — controlled condition matrix and recorded-run coverage audit |
| Writing & QA | [Research Write](skills/research-write/SKILL.md) | `write` — claim-to-section writing packet and unsupported-claim holds |
| Research planning | [Research Context](skills/research-context/SKILL.md) | `context` — scope handoff, allowlisted file inventory and incremental diff |
| Research planning | [Research Filter](skills/research-filter/SKILL.md) | `filter` — evidence-backed eligibility gates |
| Literature | [Research Literature](skills/research-literature/SKILL.md) | `literature` — search exported bibliography, detect duplicate/conflicting DOI and unresolved citation keys |
| Literature | [Evidence Trace](skills/evidence-trace/SKILL.md) | `trace` — claim/source register, quote/hash check |
| Data & analysis | [Research Data](skills/research-data/SKILL.md) | `data` — typed CSV validation, missing/range/duplicate-key checks, derived JSON |
| Data & analysis | [Research Analysis](skills/research-analysis/SKILL.md) | `analysis` — grouped descriptive stats, OAT sensitivity, SVG scatter |
| Writing & QA | [Research Check](skills/research-check/SKILL.md) | `check` for value and unit checks, `audit` for linked files, context, origin, repeats and change impact |
| Writing & QA | [Research Review](skills/research-review/SKILL.md) | `review` — question–method–evidence–validation map |
| Writing & QA | [Research Revision](skills/research-revision/SKILL.md) | `revision` — protected elements; optional read-only Word/PowerPoint snapshots |
| Reproducibility | [Research Reproduce](skills/research-reproduce/SKILL.md) | `reproduce` — explicit run manifest and SHA-256 drift detection |

**Two ways to use it:** natural-language workflow skills in Codex, or deterministic local commands without an AI model. Each skill includes its own independent helper. An ordinary task only loads the relevant skill, not the entire toolbox.

## Install Codex skills

Copy the complete directories in `skills/` into your actual Codex skills folder (`$CODEX_HOME/skills` or `~/.codex/skills`). The installers preflight selected skills and refuse existing targets.

| Platform | First installation |
|---|---|
| Windows PowerShell | `.\install.ps1` |
| macOS/Linux | `sh install.sh` |

To preview only Research Mode in a **new** directory:

```powershell
.\install.ps1 -Destination ./preview-skills -Skills research-mode
```

```sh
sh install.sh ./preview-skills research-mode
```

Existing users should compare old and new skill directories and preserve their local changes before updating. You can pass your actual skill directory and selected skill names to either installer. Use other compatible clients' documented skill discovery locations; configuration is not changed automatically. Reopen the conversation if a skill is missing. Explicit invocation is more predictable than automatic discovery.

### Natural-language examples

- Use `$research-mode` to coordinate this full research task, select the route, and resume from verified checkpoints.
- Use `$research-design` to plan controlled conditions, repetitions, and review validation.
- Use `$research-write` to draft from verified statements, separating unsupported claims.

- Use `$research-literature` to reconcile these exported references and manuscript citation keys; flag missing sources.
- Use `$research-data` to validate the CSV against these units, ranges and sample identifiers.
- Use `$research-analysis` to compare repeated measurements and create a labeled plot without silently dropping data.
- Use `$research-check` to reconcile the latest outputs and manuscript results.
- Use `$research-reproduce` to capture the files for this run and verify them before rerunning.

Complementary: [Evidence Loop for Codex](https://github.com/AxiomVanguard/evidence-loop-for-codex) provides a research-oriented execution and verification loop. ResearchForge offers concrete workflows and tools; use Evidence Loop alongside it when available, rather than requiring it as a dependency.

## Validation

```sh
npm test
```

v0.7.2 includes **82 Node.js regression groups, 6 prose-check cases, 7 optional Python document-test groups and 12 separately seeded fault cases**. These are deterministic synthetic tests, not a benchmark of AI speed or research correctness. The suite includes the original, toolbox, Research Mode, linked-audit, merge and Doctor regression groups. Run the optional document tests separately with Python 3.10+. The Research Mode tests exercise every route, checkpoint identity, evidence gates, dependency invalidation, design coverage and writing packet. The 18-step toolbox demo and separate 13-step interrupted-work demo run in CI. CI runs the suite on Linux and Windows; Windows also exercises the optional PowerShell DOCX snapshot. See [tests](tests/README.md).

**Scope:** local reference search is not internet-wide literature search; the skill can use scholarly search tools available to the agent. A DOI format check is not registry verification. Descriptive statistics and one-at-a-time sensitivity do not establish causation, inference, or scientific validity. Hash verification does not prove that a command ran. Model behavior and time savings are not yet benchmarked.

No telemetry, credential collection, hidden memory scraping, hosted dependency or automatic publication. Inputs are read-only; derived reports and figures are written only through explicit output redirection or a new demo directory. Use authorized files and keep unpublished work in a private workspace.

MIT License. All examples are fabricated for validation, not actual research.
