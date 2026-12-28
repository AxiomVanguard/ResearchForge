# Research Workflow Skills

**Six practical, composable Agent Skills for evidence-centered research.** Built for Codex; designed around everyday research workflows rather than a particular discipline. The goal is less context loss, fewer untraceable claims, and fewer avoidable revisions.

[中文说明](README.zh-CN.md) · [Validation](tests/README.md) · [Example](examples/README.md) · MIT License

| Skill | Use it when | Output / deterministic aid |
|---|---|---|
| [Research Context](skills/research-context/SKILL.md) | Returning to an interrupted project or handing work off | Compact current-state handoff; allowlisted SHA-256 inventory/diff |
| [Research Filter](skills/research-filter/SKILL.md) | Choosing among questions or methods | Evidence-backed hard/soft gates; eligibility checker |
| [Evidence Trace](skills/evidence-trace/SKILL.md) | Auditing claims, parameters, formulas, references | Claim/source register; local quote/hash checker |
| [Research Check](skills/research-check/SKILL.md) | Reconciling tables, plots, code and reports | Keyed numeric comparisons with explicit unit conversion/tolerance |
| [Research Review](skills/research-review/SKILL.md) | Reviewing a proposal or manuscript | Question-method-evidence-validation map and prioritized critique |
| [Research Revision](skills/research-revision/SKILL.md) | Applying supervisor feedback or format-only edits | Protected-element difference audit; optional read-only DOCX snapshot |

Each skill is independently installable. Only load the skill appropriate to the current task. This collection complements [Evidence Loop for Codex](https://github.com/zhangzhenmeng67-prog/evidence-loop-for-codex), which coordinates complex execution and verification. It does not replace domain methods, discipline-specific evidence standards or human scientific judgment.

## Install

Clone or download the repository. Copy the **six individual directories** inside `skills/` into your Codex skills folder (`$CODEX_HOME/skills`, or `~/.codex/skills` when CODEX_HOME is unset). Don't copy only SKILL.md; references and scripts belong with it.

Windows PowerShell, from the repository:

```powershell
.\install.ps1
# Or specify your actual custom Codex skills directory:
.\install.ps1 -Destination 'D:\my-codex-home\skills'
```

macOS/Linux, from the repository:

```sh
sh install.sh
# or sh install.sh /path/to/codex/skills
```

Installers refuse existing target skill directories rather than overwriting local edits. If updating, review existing changes and back up your old skill directories first. For a different compatible Agent Skills client, use its documented discovery directory. No client configuration is changed automatically. Start a fresh Codex conversation if skills are not yet listed. Natural requests may trigger skills; explicit invocation is more predictable.

## Try it

- `Use $research-context to recover the latest active research decisions and next action from these project files.`
- `Use $research-filter to compare these three study designs against the agreed hard constraints.`
- `Use $evidence-trace to audit the source of each parameter in this table.`
- `Use $research-check to reconcile the manuscript tables with the latest experiment results.`
- `Use $research-review to assess whether my methods and validation support the conclusions.`
- `Use $research-revision to fix only the supervisor's latest comments and verify protected content.`

The optional helpers require **Node.js 14+**; no package installation, API key or network access. The optional DOCX snapshot uses PowerShell and .NET's ZIP/XML readers. The skills also work manually when a helper is unavailable. All helpers are read-only with respect to input files.

## Validation & limitations

Run `node tests/run.js`. CI runs the test suite on Linux and Windows; a Windows-only optional synthetic DOCX test runs in PowerShell. See [tests](tests/README.md) for coverage. The helpers check deterministic invariants on actual inputs; they do not establish scientific truth, model behavioral improvement, or comprehensive document preservation. Externally referenced evidence remains unverified unless independently inspected. No invented efficiency statistics or benchmark claims.

## Privacy

No telemetry, credentials, hidden memory scraping, hosted dependency or automatic publication. The context inventory reads only explicitly allowlisted project files. All demonstrations are fabricated research examples, not real unpublished data. Keep your real handoffs, claim registers and sources in your own authorized project workspace.

## License

MIT. This is an original companion collection to Evidence Loop, not a copy of a previously published scientific skill pack.
