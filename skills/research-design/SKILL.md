---
name: research-design
description: Plan experimental or simulation study designs, including control/baseline, factors and levels, independent experimental units, repetitions, blocking, validation and stop criteria; generate an explicit condition matrix and audit planned versus recorded runs. Use when designing test series, controls, or parameter studies. Chinese triggers include 试验设计、样品数量、重复测量、实验条件。
---
# Research Design

1. Identify the testable question, primary outcome, observation unit, independent replicate (not simply repeated readings), relevant controls, resources and decision criterion. Preserve the user's scope and existing constraints.
2. Choose a design justified by the question: factorial for interactions when feasible, one-at-a-time for a local sensitivity question, custom for constrained or fractional designs where appropriate. Document the basis for all factor levels and units. Check feasibility and whether evidence supports the range; do not fabricate parameters.
3. Define randomization, blocks, confounders, repeat protocol and independence. Justify sample size from method-specific power, precision or feasibility; do not invent a sample-size guarantee. If model calibration is involved, preserve independent validation cases.
4. Use [design matrix](references/design.md) for finite-factor condition and replicate planning; distinguish planned runs from actual observations. The helper generates a matrix and checks recorded coverage only. Use suitable domain-specific tools for advanced designs, power calculations or safety/ethical review.
5. Review feasibility, failure criteria, acceptance metrics, measure definitions, safety/ethical requirements and actual equipment access. Do not run costly experiments or export private data without authorization.
6. Deliver the matrix, rationale, expected outcome, validation strategy and unresolved conditions. Save or verify run records with research-reproduce when available.
Use design steps CONFIG RECORDS for repeated stage/reading records; the [steps guide](references/steps.md) distinguishes IDs from loading and unloading points. Distinct identifiers do not prove independent specimens.
