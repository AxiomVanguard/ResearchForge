# Revision contract

Use an explicit before and after inventory extracted from the original and edited artifacts, with stable IDs for protected components. Example: `{"before":[{"id":"table2.row3.value","kind":"number","value":"12.0 MPa"},{"id":"comment:17","kind":"comment","value":{"text":"Check source","anchor":"paragraph:4"}}],"after":[...],"allowed":[{"id":"paragraph:4.text","operation":"change","reason":"Approved wording edit"}]}`.

Each item requires unique id, kind, and a JSON value (preserve exact text; structured objects compare by sorted keys). Allowed operations: add, remove, change; each must be tied to a requested change and reason. No wildcards. A permission is an upper bound, not proof that the required edit happened. Use `node "<skill>/scripts/revision.js" "<contract.json>"` to report changed items and violations. Missing items or changes outside allowed scope fail. An unused permission is reported for review, not automatically a failure.

Collect inventory independently using document tools or extraction from package XML (DOCX/PPTX), not copied summaries. Include comment IDs, anchors, text and status; field codes and equations, citation keys/targets, media hashes, table cells and stable anchors as relevant. For layout-only compare every substantive element; exclude layout styles intentionally. For changed section text, record protected numeric/citation/equation subitems separately. The script cannot extract Word/PPT automatically, verify completeness, inspect rendering or judge meaning. Missing or unavailable extraction means that portion remains unchecked.

## Optional Word snapshot (PowerShell)

For format-only DOCX edits, this helper reads selected OOXML parts without opening or editing the document. It inventories paragraph text/tokens, field instructions, formulas, selected tracked-change markers, comment metadata/anchors, footnote references, embedded media bytes and selected relationship targets. It ignores ordinary run formatting; complex objects are compared conservatively as XML. Run on the original and revision separately:

    $before = & "<skill>/scripts/word-snapshot.ps1" -Document "original.docx" | ConvertFrom-Json
    $after = & "<skill>/scripts/word-snapshot.ps1" -Document "revised.docx" | ConvertFrom-Json
    $contract = @{ before=@($before); after=@($after); allowed=@() } | ConvertTo-Json -Depth 40
    [IO.File]::WriteAllText("revision-contract.json",$contract,[Text.UTF8Encoding]::new($false))
    node "<skill>/scripts/revision.js" revision-contract.json

For intentionally changed anchors, explicitly add authorized operations to the contract (and compare protected sub-items separately). Ordinal paragraph IDs are suitable for format-only changes with unchanged structure; inserted/deleted/reordered paragraphs may require manual stable-anchor mapping. The helper does not inventory all OOXML parts, table topology, styles, chart internals, custom XML, advanced revision metadata or equation meaning. Use the appropriate native document tools for these, and render/inspect the file. It is not a full DOCX integrity validator. PPTX and other formats require separate extraction.
