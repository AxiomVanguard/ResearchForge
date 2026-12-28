# Incremental inventory

The optional Node.js helper operates only on an **explicit allowlist** of regular, project-relative files (no globbing or recursive scan). It follows no symbolic links within the root and rejects paths outside it. Use a reviewed JSON array of relative paths; never include credentials, private keys, hidden configuration or unrelated files.

Run with Node.js >=14:

    node "<skill>/scripts/inventory.js" snapshot "<project>" "<allowlist.json>" > "<new-inventory.json>"
    node "<skill>/scripts/inventory.js" diff "<previous-inventory.json>" "<new-inventory.json>"

Use distinct output paths; save the old snapshot until you have reviewed the diff. The snapshot includes relative path, status, byte length and SHA-256. Missing files are explicit; added, removed, changed and unchanged refer to inventory membership/content only. Review added/changed sources, and revisit any result depending on a missing/removed source. If the selected files change while hashing, rerun for a stable snapshot. No model, network, or background service is used.

The inventory does not prove that the selected files are complete or authoritative. Newly created files not on the allowlist are invisible; revise the allowlist when scope changes.
