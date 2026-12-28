# Claim packet

~~~json
{
 "goal":"Draft a results paragraph",
 "audience":"Scientific reader",
 "sections":[{"id":"results","heading":"Results","purpose":"Report observed group response","claimIds":["c1"]}],
 "claims":[{"id":"c1","statement":"The synthetic mean response is 2 units.","type":"observed","status":"supported","sources":[{"locator":"summary.json#group-A","role":"computed result"}]}]
}
~~~
Types are observed, derived, literature, assumption, unknown and contradicted. Status is supported, conditional, unverified, contradicted. A conditional statement requires a qualifier; supported/conditional requires at least one source locator. Assumptions cannot be presented as supported findings. Use conditional with an explicit qualifier and locator to describe a justified assumption without giving it evidentiary status. Unknown or contradictory claims are held for verification; absent/unplaced claims are flagged.

~~~sh
node toolbox.js write packet claim-packet.json
~~~
Outputs sections with original claim statements, source locators, qualifiers and dispositions draft-with-evidence, state-as-assumption or hold-for-verification. The program does not write new prose, parse manuscript claims, verify source content, infer statistical validity or generate citations. It is the handoff from a verified claim register to a human/agent writer. Exit 1 for holds or structural findings, 2 invalid input. Inputs remain read-only.
