---
name: research-data
description: Profile, validate and prepare tabular research data from experiments, observations or simulation exports with explicit column schemas, missing-value rules, unique sample keys and range constraints. Use before numerical analysis or merging datasets. Chinese triggers include 数据清洗、来源隔离、缺失值、重复记录。
---
# Research Data

1. Establish the authoritative raw file, observation unit, repeat/replicate meaning, case IDs, expected columns, units, missing-value convention and permitted transformations. Preserve immutable raw inputs.
2. Inspect delimiter, encoding, header, record count, types, ranges and uniqueness. Use [CSV contract](references/csv.md) for UTF-8 CSV/TSV and declared schema. Non-tabular and very large data need appropriate domain tools.
3. Treat missing, invalid, and duplicated records distinctly. Do not map missing values to zero, drop outliers, average repeated observations or infer units without a documented basis and user-approved analysis rules.
4. Resolve issues with source evidence or flag them; do not silently coerce suspicious records. Use prepare only after schema agreement; save the resulting JSON as a separate derived artifact. Never overwrite raw files.
5. Record raw/derived locations, column definitions, units, accepted transformations, remaining gaps and counts. For paired comparisons preserve the matching key and confirm equivalent conditions.

The helper validates declared rules and emits typed records only if all required fields and keys pass. It does not infer physical constraints, perform imputation or establish measurement validity.
For optional origin-label and sample bookkeeping use the [provenance extension](references/provenance.md). Treat matching known values as suspicious candidates, not proof of mislabeling; verify the original records.
