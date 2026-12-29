# Repeated observations and stages

    node toolbox.js design steps steps.json records.csv

Use a configuration declaring specimenField, stepField, optional groupField, phaseField, loadField, phaseAliases, claimedSampleSize, expectedSpecimens, expectedPerGroup, and expectedLoadingPoints. Data can be CSV/TSV or JSON records. Stages may be zero, loading, unloading, repeat (or explicit aliases). Multiple readings at the same specimen/phase/step are counted separately from distinct identifiers. Distinct labels are not proof of independent biological or physical samples; validate design and identifiers. The report's legacy independentSpecimens is a count of unique IDs, not an inference of independence.
