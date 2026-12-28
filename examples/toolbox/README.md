# End-to-end synthetic study | 综合科研案例

The six fabricated observations represent two load conditions with three independent sample IDs per condition. This is **not** actual experimental evidence or a validated physical model. The intentionally simple illustrative responses make expected arithmetic independently checkable.

Run from the repository root:
```sh
node toolbox.js demo
node toolbox.js demo demo-output
```
The first command cleans up its temporary output after reporting. The second refuses an existing directory and retains every report. Results are local.

| Step | Expected evidence |
|---|---|
| Literature | two fictional metadata records, all citation keys reconciled; a deliberate missing key is flagged |
| Data | six typed measurements; deliberate duplicate key and bad number rejected without emitting partial rows |
| Analysis | group means 2 and 3 mm; control sample SD 0.2 mm; six-point SVG; local OAT response sensitivity |
| Evidence | literal protocol passage supports units; no external source authenticity claim |
| Check | 2.9 mm stale value differs from the 3 mm baseline; corrected record passes |
| Review | pending independent validation is flagged, rather than claiming a validated scientific result |
| Revision | permitted description edit preserves the response unit |
| Filter | descriptive question is eligible, generalized claim blocked |
| Context | hashes explicitly selected raw/schema/report files |
| Reproduce | selected run artifacts match, deliberate one-byte drift detected, restored result matches |

Each expected finding is asserted or checked; exit 1 from a checker can be the **correct** outcome when defects exist. The demo exits 0 only after verifying the expected outcomes.

### Run individual tools

```sh
node toolbox.js literature search examples/toolbox/bibliography.json "calibration"
node toolbox.js literature audit examples/toolbox/bibliography.json examples/toolbox/citations.json
node toolbox.js data prepare examples/toolbox/measurements.csv examples/toolbox/schema.json > prepared.json
node toolbox.js analysis summary prepared.json response group
node toolbox.js analysis plot prepared.json load response "Load (N)" "Response (mm)" > scatter.svg
node toolbox.js analysis sensitivity examples/toolbox/sensitivity.json
```

The other six tools have their own small examples in [examples](../README.md). For commands and their contracts run `node toolbox.js help`, then read the relevant skill reference. The demo is a deterministic smoke/integration test, not a benchmark of agent capability, scientific conclusions or real-world performance.
