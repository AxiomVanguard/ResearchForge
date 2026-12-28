# Scoped audit contract

Use Node.js 14+ from this skill directory. In a full checkout, replace `node scripts/audit.js` with `node toolbox.js audit` from the repository root. All control files, data and documents must be inside the selected local ROOT. Name each by its exact relative path, using forward slashes.

~~~sh
node scripts/audit.js find ROOT search.json
node scripts/audit.js run ROOT plan.json
node scripts/audit.js run ROOT plan.json previous.json
~~~

## Select the scope

Only use trusted, stationary local directories and files reviewed for disclosure. Use an ordinary directory, with no linked ancestors. Keep the tree unchanged while reading. The tool never scans a directory, opens URLs or expands patterns. Hidden components, absolute child paths, traversal, device names, links, hard-linked inputs, common sensitive filenames and case collisions are rejected. Filename filters cannot detect private content under arbitrary names. Reports include names, labels and values. Keep them local. Each input is limited to 8 MiB, with 32 MiB total including controls. UTF-8 only.

For discovery, supply a separate request such as

~~~json
{"files":["note.md","digest.txt"],"terms":["pulse duration","rising edge"]}
~~~

Up to 256 files and 64 distinct case-sensitive literal terms. Search uses physical lines of TXT, Markdown, CSV, JSON and raw HTML. It returns zero-based term indices and one-based lines, without snippets. Missing terms are reported across the request. A hit can occur in a comment or markup. Review the actual context. Discovery never adds files to a plan. Narrow requests above 10,000 hits or about 250,000 lines per file.

## Declare comparisons

~~~json
{
  "sources":[{"path":"pulses.json","origin":"measured","keys":["pulse-a"]}],
  "documents":[{"path":"note.md","expects":["pulse-a"]}],
  "conversions":[{"from":"s","to":"ms","scale":1000,"offset":0}]
}
~~~

Each declared key has one source. Each document lists its expected keys and can also declare `"dependsOn":["other-note.md"]` for a dependency on another listed document. Edges run from a source to every document expecting one of its keys and from each named prerequisite to its dependent. Declare direct dependencies even when no number changes. Duplicate paths, unowned expectations, unknown targets and cycles are errors. Only listed expectations are checked. Use at most 256 sources and 256 documents, 10,000 combined keys and expectations, 20,000 total records and 64 conversions.

Use a JSON array for a source, for example

~~~json
[{"key":"pulse-a","metric":"pulse duration","version":"violet","condition":"amber","point":"pixel east","reference":"rising edge","origin":"measured","sample":"lamp-x","stage":"warm","reading":"first","value":73.125,"unit":"ms"}]
~~~

For a document, use the same JSON structure or independently extract each reported result into a Markdown or TXT line. Start each marked line with `@result ` and one JSON object.

~~~text
@result {"key":"pulse-a","metric":"pulse duration","version":"violet","condition":"amber","point":"pixel east","reference":"rising edge","origin":"measured","sample":"lamp-x","stage":"warm","reading":"first","value":0.073125,"unit":"s"}
~~~

JSON also accepts successful `data prepare` output with `valid: true`, empty `issues` and matching `rows`. Use string identifiers and a finite numeric value. Each JSON row locator is an array index starting at one. Text locators count physical lines starting at one. Only marked records are evaluated, including markers inside code blocks. No automatic parsing of prose, OCR, PDF, DOCX, PPTX or embedded figures. Unsupported inputs are flagged without reading. A separately transcribed JSON file verifies only that transcription. Check its accuracy against the original.

- Match metric, version, condition, point, reference and origin exactly. Missing or placeholder context such as `unknown` is unverified. Define the reference explicitly, including for absolute quantities. Use `measured`, `simulated` or `planned`. A source row must agree with the plan. Conflicts stop numeric comparison for that record. Origin labels must be independently substantiated.
- Optional sample, stage and reading labels belong together. Give each different physical specimen a unique sample ID across the plan. Keep it stable through stages and repetitions. Duplicate source identities under different keys are errors. Counts use accepted source records only, never copies. Within each context, repeated readings are the number beyond the first per sample and stage. Ungrouped records have no sampling labels. The measured ID count describes distinct labels, without proving independence.
- Use explicit directional unit conversions from document to baseline. Apply `value * scale + offset` with positive scale. Only sources may specify nonnegative `abs_tol` and `rel_tol`. Tolerance is the larger of the absolute tolerance and the absolute baseline value times relative tolerance. Both default to zero. Calculations use JavaScript numbers. Review precision and conversion validity independently.

## Review changes

Save the approved report or just its `snapshot` object in a new UTF-8 JSON file inside ROOT, separate from all inputs. Use a new output filename each time. Windows PowerShell 5 redirection can produce UTF-16. Use `Set-Content -Encoding UTF8` with UTF-8 native output decoding. The example demo saves its own temporary UTF-8 snapshot.

Re-run with the same byte-for-byte plan and the previous JSON filename. The comparison uses SHA-256 over raw file bytes and file status. A plan change requires a new reviewed baseline. Only current plan paths are opened. The prior snapshot is trusted history, never a source of paths. Changes are file-level, including formatting edits. `impact.affected` includes changed or unavailable files and all their declared descendants. `unaffected` means outside that list. Check `results` separately for individual discrepancies. Every run evaluates the current records again. No incoming snapshot means `impact: null`.

Exit 0 means all specified checks passed, 1 means findings (including a change needing review), 2 means invalid or unsafe input. `consistent` can be true while `valid` is false when only bytes changed. See `snapshot.files` for missing, unsupported and non-text files. Neither indexed terms nor matching records establish semantic support. `semanticSupportVerified` stays false.
