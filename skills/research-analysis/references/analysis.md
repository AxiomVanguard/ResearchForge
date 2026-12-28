# Quantitative helpers

Use a JSON array of records or `{"rows":[...]}` from research-data prepare. Each analyzed numeric field must exist; explicit null is missing. Summary groups by an optional exact scalar field and reports valid count, missing count, mean, minimum, maximum and sample SD (n−1; null when n < 2). Empty groups cannot be inferred. No confidence intervals or p-values.

```sh
node scripts/analysis.js summary data.json response group
node scripts/analysis.js plot data.json input response "Input (N)" "Response (mm)" > scatter.svg
```

Plot requires complete finite x/y values (1–10000 points); no silent omission. It emits standalone SVG with escaped axis text. Use an appropriate plotter for publication-quality multi-series, error bars, log axes and other specialized styles. Inspect the generated figure and labels before submission.

OAT sensitivity accepts:
```json
{"responseUnit":"mm","baseline":{"parameters":{"load":10,"stiffness":20},"response":2},"cases":[{"id":"load-up","parameters":{"load":12,"stiffness":20},"response":2.4}]}
```
```sh
node scripts/analysis.js sensitivity sensitivity.json
```
Each case must have exactly one changed parameter, with identical parameter names. Outputs absolute change, finite-difference slope, percent changes and normalized sensitivity (relative response change / relative parameter change). Zero baseline makes corresponding percentage/normalized sensitivity null. Parameter units are supplied externally; slopes have response-unit/parameter-unit. These are local finite differences, not derivatives, global sensitivities or causal effects. Exit 2 on invalid inputs or overflow; input files are never modified.
