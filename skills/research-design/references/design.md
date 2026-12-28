# Design matrix contract

~~~json
{
  "question":"Compare response under two controlled conditions",
  "outcome":"Response (arbitrary units)",
  "observationUnit":"Independent specimen",
  "replicateRationale":"Three fabricated rows per condition for demonstrating the tool; not a power calculation",
  "layout":"factorial",
  "replicates":3,
  "factors":[{"name":"setting","levels":["A","B"]},{"name":"duration","levels":[1,2],"unit":"s"}],
  "baseline":{"setting":"A","duration":1}
}
~~~
Layout factorial enumerates all combinations; one-at-a-time enumerates baseline and each single-factor change; custom requires a conditions array of complete explicit factor objects including baseline. Level types: nonempty string, boolean or finite number; exact typed equality. Replicate count is an analyst-supplied integer, not calculated. Maximum 10000 factorial conditions and 100000 runs.

~~~sh
node toolbox.js design matrix design.json > planned.json
node toolbox.js design audit design.json actual-runs.json
~~~
Actual runs is an array: {"sampleId":"unique-independent-ID","replicate":1,"factors":{"setting":"A","duration":1}}. The audit checks planned coverage, missing or unexpected run, duplicate sample IDs and replicate keys. It does not prove independence, randomization, statistical power, scientific validity or actual execution. Exit 1 on coverage discrepancies, 2 for invalid spec or malformed records. Inputs read-only, planned run IDs are not observed sample IDs.
