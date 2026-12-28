# Decision register

A JSON register is useful for repeated screening. Example:

```json
{
  "gates": [{"id":"gap","hard":true},{"id":"access","hard":true},{"id":"cost","hard":false}],
  "candidates": [
    {"id":"baseline","checks":[
      {"gate":"gap","status":"fail","reason":"Already addressed in the same population","evidence":["source A, section 3"]},
      {"gate":"access","status":"pass","reason":"Data access confirmed","evidence":["approval record B"]},
      {"gate":"cost","status":"unknown","reason":"Estimate pending","evidence":[]}
    ]}
  ]
}
```

Run `node "<skill>/scripts/screen.js" "<register.json>"`. A missing check counts as unknown. A hard fail makes a candidate rejected; any hard unknown blocks eligibility; only all hard passes make a candidate eligible for qualitative comparison. Soft gates never compensate for a failed hard gate. Include reasons for all recorded checks and at least one locator for pass/fail. The tool validates unique gate/candidate IDs and reports the status and failed/unknown gates, not a scientific score. Use richer narrative evidence where necessary. Record revised candidates under a new version or ID.
