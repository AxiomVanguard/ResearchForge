# CSV validation and derived data contract

```json
{
  "delimiter": ",",
  "missingTokens": ["", "NA"],
  "key": ["sample", "replicate"],
  "columns": [
    {"name":"sample","type":"string","required":true,"trim":true},
    {"name":"replicate","type":"integer","required":true,"min":1},
    {"name":"response","type":"number","required":false,"unit":"mm","min":0}
  ]
}
```

Schema columns must match all headers; define each column explicitly. Types: string, number (finite decimal/scientific notation), integer (safe JavaScript integer), boolean (literal true/false). Only `trim:true` removes surrounding whitespace. `missingTokens` uses exact matching after any declared trimming. Optional missing fields are preserved as null. Key columns must be required; compound keys are compared after typing. Range checks are inclusive, and unit labels are recorded, not converted. Use code or evidence trace for any real unit conversion.

```sh
node scripts/data.js profile input.csv schema.json
node scripts/data.js prepare input.csv schema.json > derived.json
```

The parser accepts escaped double quotes, embedded newlines, CRLF/LF, optional UTF-8 BOM, comma/tab/semicolon. A ragged record, undeclared/missing header, duplicate key, or bad value produces exit 1 and a report; prepare emits no derived rows when issues exist. Invalid CSV/schema produces exit 2. Record numbers count logical records starting with header 1; quoted newlines are not new records. Limit: 32 MiB input, load in memory. No source file mutation.
