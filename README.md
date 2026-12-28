# ResearchForge

**From research question to reproducible result.** A local-first toolbox of ten independent Agent Skills and executable checks for Codex, built for day-to-day research rather than one field or application.

[中文说明](README.zh-CN.md) · [Walkthrough](examples/toolbox/README.md) · [Validation](tests/README.md) · MIT License

### Five research modules, ten practical tools

| Module | Skill | Executable command / output |
|---|---|---|
| Research planning | [Research Context](skills/research-context/SKILL.md) | `context` — scope handoff, allowlisted file inventory and incremental diff |
| Research planning | [Research Filter](skills/research-filter/SKILL.md) | `filter` — evidence-backed eligibility gates |
| Literature | [Research Literature](skills/research-literature/SKILL.md) | `literature` — search exported bibliography, detect duplicate/conflicting DOI and unresolved citation keys |
| Literature | [Evidence Trace](skills/evidence-trace/SKILL.md) | `trace` — claim/source register, quote/hash check |
| Data & analysis | [Research Data](skills/research-data/SKILL.md) | `data` — typed CSV validation, missing/range/duplicate-key checks, derived JSON |
| Data & analysis | [Research Analysis](skills/research-analysis/SKILL.md) | `analysis` — grouped descriptive stats, OAT sensitivity, SVG scatter |
| Writing & QA | [Research Check](skills/research-check/SKILL.md) | `check` — same-key numeric and unit consistency |
| Writing & QA | [Research Review](skills/research-review/SKILL.md) | `review` — question–method–evidence–validation map |
| Writing & QA | [Research Revision](skills/research-revision/SKILL.md) | `revision` — protected elements; optional read-only Word snapshot |
| Reproducibility | [Research Reproduce](skills/research-reproduce/SKILL.md) | `reproduce` — explicit run manifest and SHA-256 drift detection |

**Two ways to use it:** natural-language workflow skills in Codex, or deterministic local commands without an AI model. Each skill includes its own independent helper. An ordinary task only loads the relevant skill, not the entire toolbox.

## Try the toolbox in one minute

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

## Install Codex skills

Copy each complete directory inside `skills/` to your actual Codex skills folder (`$CODEX_HOME/skills`, or `~/.codex/skills`). The installers preflight every selected skill and refuse existing targets rather than overwriting your work.

| Platform | New installation |
|---|---|
| Windows PowerShell | `.\install.ps1` |
| macOS/Linux | `sh install.sh` |

For existing ResearchForge users, safely add only the four v0.2 skills to your current installation:

```powershell
.\install.ps1 -Destination 'D:\my-codex-home\skills' -Skills research-literature,research-data,research-analysis,research-reproduce
```

```sh
sh install.sh /path/to/codex/skills research-literature research-data research-analysis research-reproduce
```

Use the discovery directory documented by any other compatible Agent Skills client. No client configuration is automatically changed. Reopen a conversation if new skills are not listed. Natural language may trigger discovery; explicit invocation is more predictable.

### Natural-language examples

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

The original 19 test groups remain, plus the new toolbox tests and an 18-step integrated synthetic workflow. CI runs the suite on Linux and Windows; Windows also exercises the optional PowerShell DOCX snapshot. See [tests](tests/README.md).

**Scope:** local reference search is not internet-wide literature search; the skill can use scholarly search tools available to the agent. A DOI format check is not registry verification. Descriptive statistics and one-at-a-time sensitivity do not establish causation, inference, or scientific validity. Hash verification does not prove that a command ran. Model behavior and time savings are not yet benchmarked.

No telemetry, credential collection, hidden memory scraping, hosted dependency or automatic publication. Inputs are read-only; derived reports and figures are written only through explicit output redirection or a new demo directory. Use authorized files and keep unpublished work in a private workspace.

MIT License. All examples are fabricated for validation, not actual research.
