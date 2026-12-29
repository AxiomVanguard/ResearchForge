---
name: research-literature
description: Build and reconcile a literature corpus, screen search results, deduplicate exported reference records and audit citation keys against the bibliography. Use for systematic search logs, local bibliography queries, missing references and DOI metadata conflicts. Chinese triggers include 文献检索、参考文献、引用核验。
---
# Research Literature

1. Define the question, subject boundaries, inclusion/exclusion rules, date coverage and search sources. When external search is requested, use available authorized scholarly search tools; retain exact queries, dates, sources, result IDs and access limits. Do not imply an exhaustive search when databases are inaccessible.
2. Collect bibliographic metadata from the publisher, registry or an authorized reference export. Preserve original records and IDs. Separate bibliographic identification from full-text access and from relevance to a claim. Never supply invented titles, DOI values or conclusions.
3. For a local CSL-JSON bibliography use [catalog and audit](references/catalog.md). Search locally for candidates, check duplicate DOI/title conflicts and reconcile explicitly extracted citation keys. Review ambiguous duplicates manually (versions, corrections, preprints, translations), rather than merging them automatically.
4. Screen title/abstract first and then full text when available. Track inclusion, exclusion with reason, pending access and study limitations. Verify a claim using the actual relevant passage, methods and population/conditions, not metadata or a search snippet.
5. Return a deduplicated shortlist, search log, unresolved citation keys and evidence-access gaps. If an evidence register is needed, produce the source locations for claim audit; use $evidence-trace if available.

The local tool does not fetch papers, query a registry, validate DOI ownership or prove that a citation supports a claim.
