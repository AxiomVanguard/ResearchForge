---
name: research-revision
description: Apply scoped manuscript, report, slide or research document revisions while protecting unaffected text, numerical results, formulas, citations and comments; use for supervisor comments, format-only changes and controlled scientific edits. Chinese triggers include 论文修改、保护原稿、只改指定页。
---
# Research Revision

Change only the requested parts of the latest authorized document. Preserve scientific content and the user's ability to inspect or revert changes.

1. Identify the actual latest base and requested edits, including current comments/track changes where applicable. Do not merge superseded feedback unless instructed. Resolve conflicting comments only within scope; preserve originals and create a revised copy unless explicitly asked to edit the original.
2. Make a revision plan by stable anchors (section/paragraph/table cell/slide/object or comment ID), permitted edits and protected content. Distinguish **layout-only**, **wording-only**, **substantive revision**, and **comment resolution**. For layout-only protect text, numbers, equations, citations, comments and object inventory. For wording-only protect meaning, values, units, citations and unrelated sections.
3. Capture a before snapshot from the actual document, including affected anchors and protected elements. Use native document tooling and appropriate format-specific skills; avoid plain-text reconstruction of rich documents. Avoid accepting/rejecting tracked changes, deleting comments, flattening editable formulas or changing values unless requested.
4. Apply precise edits to the copy. If a substantive change affects dependent tables, figures or downstream conclusions, identify the dependency and update only within authorized scope; flag any unresolved impacts rather than silently rewriting unrelated content.
5. Independently extract a fresh after snapshot of the protected elements. For structured comparisons use [revision contract](references/revision.md) and the optional checker (including a read-only Word snapshot for DOCX format-only edits). Do not create after records by copying before records. Check actual document structure, comments, equations, images and citations as appropriate, and render/inspect affected pages and overall layout (pagination, clipping, tables, captions, fonts). For a genuine wording change, also review meaning; matching numbers alone is insufficient.
6. Report what changed, verification and any unavoidable limitations. Open the resulting file to verify it is usable. Fix detected regressions and rerun checks before delivery; never silently replace or destroy the original.

Use Research Check for scientific agreement across documents. This skill protects the revision boundary, not scientific truth.
For optional Python read-only PPTX/DOCX object inventories and bounded page permissions use [document snapshots](references/documents.md). The inventory does not guarantee preservation of all rendering, style, animation, embedded objects or page layout; visually review protected outputs.
