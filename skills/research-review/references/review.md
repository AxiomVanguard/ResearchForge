# Research logic map

For each central claim: question → method/design → evidence/output → analysis → validation/alternative explanations → permitted conclusion. Use source locators at each stage. Validation may be not applicable only with a justified explanation; do not equate calibration and validation.

Optional structural JSON:

```json
{
 "questions":[{"id":"q1","text":"Does A change B?"}],
 "methods":[{"id":"m1","locator":"Methods section 2"}],
 "evidence":[{"id":"e1","locator":"Table 2, row A"}],
 "validations":[{"id":"v1","status":"pending","locator":"planned blinded comparison"}],
 "claims":[{"id":"c1","question":"q1","methods":["m1"],"evidence":["e1"],"validation":["v1"],"text":"A changes B","analysis":"between-group comparison"}]
}
```

Validation statuses: passed, failed, pending, not-applicable (with reason). Run `node "<skill>/scripts/review-map.js" "<map.json>"`. It flags missing/dangling references, empty chains and non-passing validations. It cannot judge study design or claim validity. A structurally complete map is only an audit aid. For each substantive reviewer issue record claim, locator, consequence, severity, evidence/uncertainty, corrective action and success criterion.
