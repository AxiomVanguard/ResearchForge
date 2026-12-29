# Optional local document extraction

Python 3.10+ is required for these commands. CSV/HTML/TXT and OOXML parsing use the standard library; PDF text extraction additionally requires a locally installed pypdf or pdfplumber. No OCR or document execution. Point RESEARCHFORGE_PYTHON at your interpreter if necessary.

    node toolbox.js extract scan ROOT "pulse|duration" note.docx report.pptx table.xlsx observations.csv
    node toolbox.js extract audit ROOT spec.json

Only name approved relative paths, never private or unrelated files. The files remain read-only; output contains candidate source excerpts, so keep reports local. Supported formats: DOCX main-body paragraphs/tables and legacy comments; PPTX slide parts, shapes, tables, notes and legacy comments; XLSX cached cells and rows (no formula evaluation); PDF text layer with extracted-line locations (not visual OCR); HTML text/table and selected script literals without executing them; CSV/TSV rows; MD/TXT physical lines. PowerPoint scan labels identify numbered slide parts, not necessarily the visual slide sequence. No guarantee of complete coverage of complex objects, headers, field codes, charts or images. Use approved stationary files, bounded archives and trusted regex patterns. Confirm every relevant occurrence independently.

Audit recipes explicitly declare file list, unit conversions, parameter subject patterns, optional exclusions and datum patterns, e.g.:

{
  "files": [
    "note.txt"
  ],
  "parameters": [
    {
      "id": "pulse",
      "subjectPattern": "Sensor",
      "requiredIn": [
        "note.txt"
      ],
      "units": [
        "mm"
      ],
      "datums": [
        {
          "datum": "reference",
          "key": "a",
          "pattern": "reference",
          "expected": 0.0012,
          "unit": "mm"
        }
      ]
    }
  ],
  "failOnNotFound": true
}

The regex heuristics can confuse adjacent quantities, references and semantic scope. A successful report means the declared checks matched; never claim full semantic verification. Missing required occurrences fail by default. check accepts contextual fields either in a context object or at top level: chapter, modelVersion, loadCase, point, signConvention, dataType. strictContext: true requires a baseline loadCase. Supply matching origin and context for every declared baseline field. Values may be grouped by chapter, model version and case. The original audit find/run structured workflow remains available.
