# Trace register

Suggested table: claim ID | exact claim/value & unit | evidence type | artifact/source ID + version | locator | evidence excerpt/paraphrase | conditions | derivation | support status | action.

For a machine-checkable subset, use JSON `{"claims":[{"id":"c1","claim":"...","status":"direct","sources":[{"path":"excerpt.txt","locator":"line 2","quote":"exact short excerpt","sha256":"optional 64 lowercase hex digits"}]}]}`. Status: direct, conditional, derived, assumption, contradicted, unknown. A direct/conditional/derived claim needs at least one source locator (derived needs the formula/inputs separately in the narrative). External sources can use `"url":"..."` plus locator; the helper does not fetch them.

Run `node "<skill>/scripts/trace.js" "<approved-source-root>" "<register.json>"`. Only explicitly named UTF-8 plain text sources inside the root are read. Exact excerpts match literal decoded text after CRLF/LF normalization, not OCR or semantic similarity. A missing/unmatched source or changed hash is reported; URL-only and quote-free records are unchecked. Record a fresh hash after independently revalidating a changed source; never silently refresh hashes to hide discrepancies. The files and register are private unless explicitly approved for sharing.
