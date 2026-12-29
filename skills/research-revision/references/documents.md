# Optional document object snapshots

    node toolbox.js doc-snapshot before.pptx
    node toolbox.js doc-snapshot after.pptx
    node toolbox.js revision contract.json

The read-only Python 3.10+ script returns JSON inventories of supported OOXML text, numeric tokens, cells, formulas, some image hashes, notes and legacy comments. DOCX identifiers refer to paragraphs or table/object anchors, not rendered pages. PPTX uses the presentation's slide order when relationships are available; review fallback slide-part labels. This does not cover all visual formatting, layouts, links, modern comments or embedded objects. Compare original files and visually inspect output. For a revision contract add before, after, allowed (exact ID operations) and optional allowedPages (page, reason, explicit kinds and operations) and protectedIds. Always narrow permissions. Never rely on page-level allowance for content that must remain protected within the page.
