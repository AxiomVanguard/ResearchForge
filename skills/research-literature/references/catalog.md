# Catalog format and commands

Use an array of CSL-JSON records or the minimal equivalent:
```json
[
  {"id":"sample-a","title":"Synthetic measurement study","author":[{"family":"Example","given":"A"}],"issued":{"date-parts":[[2024]]},"DOI":"10.0000/synthetic-a","abstract":"Synthetic text"}
]
```
IDs must be unique exact strings; titles are required. Optional `author` or `authors` (array of names or CSL name objects), `year` or CSL issued date, `DOI` or `doi`, and `abstract` are supported. DOI URL prefixes and casing are normalized; this is a conservative format check, not registry verification. Missing DOI is informational, since legitimate references may have none. Duplicate DOI with different titles produces an error; same DOI with same title produces a warning. Same normalized title and year is only a potential match.

```sh
node scripts/literature.js search bibliography.json "measurement"
node scripts/literature.js audit bibliography.json citations.json
```

`citations.json` is an array of exact keys already extracted from the requested manuscript, e.g. `["sample-a"]`. This script does not parse Word, LaTeX or Pandoc citations itself. Search is local, deterministic token-substring matching over title, abstract, author, DOI and year; no semantic retrieval or comprehensive recall claim. Inspect warnings even when exit code is 0. Exit 1 means an audit error; exit 2 invalid input. All input files are read-only.
