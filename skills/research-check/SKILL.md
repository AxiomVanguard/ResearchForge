---
name: research-check
description: Audit consistency of research results across data, scripts, manuscripts, tables, figures, presentations and reports by matching comparable quantities to authoritative artifacts; use to detect stale versions, mismatched values, units or conditions. Chinese triggers include 核对参数、数值一致性、工况版本、关联文档。
---
# Research Check

Verify agreement across representations of the same result, not just matching digits.

1. Determine the authoritative baseline per quantity (raw/processed dataset, agreed simulation output, validated computation). Verify version, case/sample ID, definition, units, sign convention, denominator, statistic, uncertainty and rounding. Multiple baselines may be valid; do not force unlike results to agree.
2. Identify all requested deliverables and extract actual values with locators. Use appropriate document/plot/data tools, inspect legends, axes, table headings and hidden/filtered data when relevant. Do not use a generated summary as proof of its source. Maintain explicit keys for quantities and conditions.
3. Compare like-for-like values after documented unit conversion. Derive rounding tolerance from the reported precision and method, not from an arbitrary percentage. Check categories, missing rows, duplicate IDs, sign, uncertainty, sample counts and case labels as applicable. For figure-only values record digitization uncertainty; report unextractable figures as unchecked.
4. For repeated numeric comparisons use [comparison contract](references/compare.md) and the script on independently extracted records. It validates matching keys, declared unit conversions and tolerances. Run on all required representations, not a convenient sample. Compare both baseline and observed sets to detect omitted and unexpected records.
5. Classify discrepancies by cause (version, conversion, rounding, transcription, definition, computation or unknown). Preserve independent outcomes. Fix the source only when authorized. Follow changed inputs or requirements to affected outputs and regenerate only those within scope. Reuse passing checks with unchanged dependencies and criteria, rerun failed or affected checks and flag uncertain coverage.
6. Reopen each affected deliverable as the recipient would. Follow the actual path to the result, for example select a case, open its figure and compare its caption and exported value with the source. Record any inaccessible step. Report discrepancies (key, expected, actual, difference, locator, disposition), scope and gaps. Numeric agreement alone cannot establish statistical validity or authenticity.

## Linked documents and repeated observations

Use the [scoped audit contract](references/audit.md) when several files share results, records have context or origin labels, or an upstream file has changed. From this skill directory run `node scripts/audit.js find ROOT REQUEST.json` on approved text only. Confirm candidates with the user’s scope before including them in the plan. Run `node scripts/audit.js run ROOT PLAN.json [PREVIOUS.json]` on independently recorded values.

Check the source declarations against original evidence. Keep planned, simulated and measured results separate. Report distinct sample IDs, stages and repeated readings separately. Verify physical independence from the design. Inspect inaccessible files, unmarked prose and figures manually. Follow changed dependencies through the impact list and review the results before accepting a new snapshot.

Reuse verified locators. Add Evidence Trace for unresolved provenance and Research Revision for authorized edits only.
## Optional document extraction
For explicitly selected local DOCX, PPTX, XLSX, PDF (text layer), HTML, CSV, Markdown and TXT use [document extraction](references/documents.md). It returns candidate segments and locations, not proven semantic matches. Review source context before using audit run. Never upload extraction reports automatically. The check command accepts context fields; the existing scoped audit remains available.
