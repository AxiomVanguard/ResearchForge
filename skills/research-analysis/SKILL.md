---
name: research-analysis
description: Analyze prepared quantitative research results using descriptive statistics, grouped replicates, one-at-a-time parameter sensitivity or reproducible labeled scatter figures. Use when extracting numerical trends or plotting experimental and simulation data. Chinese triggers include 描述统计、敏感性分析、科研图表。
---
# Research Analysis

1. Confirm question, data source, unit, observation unit, independent vs repeated measurements, experimental design and expected comparisons. Validate prepared data, preferably using $research-data if available.
2. Choose a method justified by design and assumptions. Descriptive statistics are not inference; for hypothesis tests, uncertainty intervals, model fitting or global sensitivity, use appropriate validated statistics tools and document assumptions, sample size, method and diagnostics.
3. For straightforward numeric summaries, OAT local sensitivity or a basic scatter plot, use [analysis contracts](references/analysis.md). Do not pool groups by default; distinguish sample standard deviation from standard error. Interpret zero-baseline relative changes as undefined.
4. Compare only otherwise-equivalent cases for local one-at-a-time sensitivity. Nonlinearity, interactions, categorical parameters, uncertainty and different perturbation sizes require appropriate methods; do not rank heterogeneous slopes as comparable.
5. For figures use the analyzed dataset, explicit physical units, legible ranges/legends and appropriate uncertainty. Verify final rendering, point count, labels, and all downstream values. Do not invent missing observations or confidence intervals.

Return computation/report locations, method, scope, sample count, missingness, units, limitations and reproducible commands.
