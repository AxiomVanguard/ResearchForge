# Research Doctor: a local, explicit quality gate

Research Doctor coordinates existing, independently runnable checks. It does not replace Research Mode planning or a scientist's judgment. Install the whole matching ResearchForge suite for every adapter, or it reports missing helpers as blocked. Node.js 14+; only the extraction adapter additionally needs Python 3.10+ (and a locally installed PDF parser for PDF text).

## Five-minute start

From a full repository checkout:

    node toolbox.js doctor-demo doctor-demo-output

The command makes a NEW directory; it refuses existing targets. Open clean-report.html and faulty-report.html to compare the two original fictional color-sensor studies. Ten clean gates pass; the second fixture contains four intentional faults. The JSON files preserve the detailed findings. No AI model or API key is necessary.

    node toolbox.js doctor list
    node toolbox.js doctor run ROOT doctor.json
    node toolbox.js doctor report report.json

Save stdout as UTF-8 if desired. PowerShell 5 redirection may create UTF-16; use Set-Content -Encoding UTF8. Reports may contain private local evidence: keep them in the authorized workspace. The standalone script in this skill has the same list, run and report commands.

## Plan contract

A version 1 JSON plan names a title, an exact relative-file allowlist (up to 128 paths, not including the plan itself), and up to 32 checks. Each has a distinct id, one supported kind, required inputs named by the registry, and optional dependsOn (check IDs). All paths use forward slashes. No globs, hidden files, traversal, absolute child paths, path aliases, symlinks, hard links or common sensitive filenames. Filename checks cannot identify private content under arbitrary names. Use a trusted stationary local root. Root ancestors must not be linked.

Example:

{
  "version": 1,
  "title": "Fictional project",
  "files": [
    "compare.json",
    "claims.json",
    "source.txt"
  ],
  "checks": [
    {
      "id": "numbers",
      "kind": "numerical",
      "inputs": {
        "records": "compare.json"
      }
    },
    {
      "id": "evidence",
      "kind": "evidence",
      "inputs": {
        "register": "claims.json"
      },
      "dependsOn": [
        "numbers"
      ]
    }
  ]
}

Select each file with the user. A nested control cannot add files beyond the reviewed allowlist. Doctor snapshots the approved bytes into a disposable local directory (16 MiB per file, 64 MiB total), executes only fixed existing helper operations, and removes the temporary copies. It does not execute a recorded run command, search directories, follow document links, install dependencies, upload, edit original files or obtain web data. Use trusted installed helper scripts from the same release; a custom installed program remains the user's trust boundary. Inputs and reports may contain sensitive content; do not select or share such content unnecessarily.

## Available check adapters

| Kind | Inputs | Checks |
| --- | --- | --- |
| numerical | records | numeric/context comparison |
| linked | plan, optional previous | scoped cross-document records and dependency impact |
| data | csv, schema | CSV profile and declared source labels |
| evidence | register | local quotations/hashes; unresolved claims or external references block |
| literature | bibliography, optional citations | local reference integrity; warnings remain review findings |
| review | map | declared logic and validation links |
| revision | contract | protected elements |
| reproduce | manifest | recorded hashes (never command execution) |
| design | spec, runs | conditions and repetition coverage |
| writing | packet | claim-to-section mappings and holds |
| extraction | spec | optional local candidate document extraction |

Refer to each existing skill's input contract. An extraction candidate is not a verified fact; no automatic conversion of prose into confirmed numerical records. If a nested source is inaccessible, missing or unsupported, do not silently substitute another version.

## Report and acceptance

Every gate is passed, findings, or blocked. Failed or blocked dependencies block downstream gates, independent gates still run. Malformed or unsafe plans exit 2, otherwise findings/blocked exit 1; all declared checks passed exits 0. The decision is checks-passed, needs-review or blocked. No weighted score compensates for failed gates. A clean report is not permission to publish, proof of semantics, scientific validity, actual experiment execution or sample independence. All source locators and evidence still require human review. Reports contain the byte hashes, specific helper results and next requirements. The HTML view is self-contained, escaped and offline; no network calls or active script.

## Reproducible fault-isolation evaluation

    node toolbox.js doctor-eval

Generates a clean synthetic baseline and fresh, independent copies with one planted fault each. Every expected detector and every unrelated gate is checked. The reports are deterministic software tests, authored by the same project, not a comparison of AI model abilities, accuracy on real research or measured time savings. See the fixture and tests for the full known inputs; untested faults remain unmeasured. For future model evaluation, use held-out fabricated scenarios, identical task context and controls, explicit acceptance criteria, fresh sessions, independently scored findings and elapsed active time. Never use actual private research by default.

## Design inspirations

This release implements original local integration; it does not vendor any competitor code or imply endorsement. Design ideas were informed by the public documentation of [K-Dense scientific-agent-skills](https://github.com/K-Dense-AI/scientific-agent-skills) (specialist tools and declared scope), [ARS-Codex](https://github.com/Imbad0202/academic-research-skills-codex) (research workflow and verification boundaries), [Co-Researcher](https://github.com/poemswe/co-researcher) (evidence gate and reproducible fault tests), and [pstack](https://github.com/cursor/plugins/tree/main/pstack) (observable checks and verification before delivery). ResearchForge applies these general ideas to its own local artifact checks.
