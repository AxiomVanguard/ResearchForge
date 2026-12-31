---
name: research-revision
description: Apply scoped manuscript, report, slide or research document revisions while protecting unaffected text, numerical results, formulas, citations and comments; use for supervisor comments, format-only changes and controlled scientific edits. Chinese triggers include 论文修改、保护原稿、只改指定页。
---
# Research Revision

Change only the requested parts of the latest authorized document. Preserve scientific content and the user's ability to inspect or revert changes.

1. Confirm and back up the latest user-edited original. Check comments, tracked changes and intentional deletions. Preserve those decisions, resolve comments only within scope and ignore superseded feedback unless requested. Work on a separate copy unless explicitly authorized to overwrite.
2. Make a revision plan by stable anchors (section/paragraph/table cell/slide/object or comment ID), permitted edits and protected content. Distinguish **layout-only**, **wording-only**, **substantive revision**, and **comment resolution**. For layout-only protect text, numbers, equations, citations, comments and object inventory. For wording-only protect meaning, values, units, citations and unrelated sections.
3. Capture a before snapshot from the actual document, including affected anchors and protected elements. Use native document tooling and appropriate format-specific skills; avoid plain-text reconstruction of rich documents. Avoid accepting/rejecting tracked changes, deleting comments, flattening editable formulas or changing values unless requested.
4. Recheck the base before applying edits and before delivery. If it changed, reconcile the requested edits against the new version and flag unresolved conflicts. For a speaker-note edit, allow only that note ID and protect the slide body and other notes. Follow substantive changes to dependent tables, figures and conclusions within scope. Flag impacts outside it.
5. Independently extract a fresh after snapshot of the protected elements. For structured comparisons use [revision contract](references/revision.md) and the optional checker (including a read-only Word snapshot for DOCX format-only edits). Do not create after records by copying before records. Check actual document structure, comments, equations, images and citations as appropriate, and render/inspect affected pages and overall layout (pagination, clipping, tables, captions, fonts). For a genuine wording change, also review meaning; matching numbers alone is insufficient.
6. Open the delivered copy and exercise the requested operation, such as viewing the edited note in presenter view. Confirm the edit took effect and protected content survived. Fix regressions, repeat affected checks and report changes, evidence and any untested step.

Add Research Check for cross-document discrepancies or requested reconciliation. This skill protects the revision boundary, not scientific truth.
For optional Python read-only PPTX/DOCX object inventories and bounded page permissions use [document snapshots](references/documents.md). The inventory does not guarantee preservation of all rendering, style, animation, embedded objects or page layout; visually review protected outputs.
