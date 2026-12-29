---
name: research-reproduce
description: Record and verify a reproducibility manifest for a research run, including explicitly selected input, code, configuration and output files, declared command and environment, and file hash comparison. Use for experiment/simulation handoff, rerun verification and artifact drift. Chinese triggers include 复现实验、运行记录、文件哈希。
---
# Research Reproduce

1. Establish the exact procedure, input data, code/configuration revision, software versions, relevant dependencies, parameter set, random seeds and expected outputs. Separate declared metadata from observed execution.
2. Select the minimum explicit file allowlist needed to reproduce the run. Keep original data immutable and never include credentials, private files, or unrelated workspace contents. Record only non-sensitive command/environment metadata.
3. Use [run manifest](references/manifest.md) to capture SHA-256 hashes and verify files later. The helper does not execute a command; inspect the run instructions, permissions and conditions before any actual rerun.
4. Where execution is authorized, rerun in an isolated directory using the declared inputs and environment; capture actual exit status and logs. Compare numerical outputs using appropriate tolerances or bit-for-bit hashes only where determinism is expected. Record any uncontrolled dependence or version mismatch.
5. Report what is present, changed, missing, or not independently rerun. A matching manifest supports byte identity, not correctness, scientific validity or reproducibility in an untested environment. Preserve the manifest and relevant verification record with the research project.
