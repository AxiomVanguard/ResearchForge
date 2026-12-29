# Declared file impact

    node toolbox.js context capture-graph ROOT graph.json
    node toolbox.js context impact ROOT graph.json baseline.json

Graph version 1 has nodes with id, relative path, kind, locator; edges have from, to, action (recompute, replot, recheck or regenerate), and optional items (strings). Example:

{
  "version": 1,
  "nodes": [
    {
      "id": "measurements",
      "path": "observations.csv",
      "kind": "data",
      "locator": "rows"
    },
    {
      "id": "chart",
      "path": "figure.svg",
      "kind": "figure",
      "locator": "panel A"
    }
  ],
  "edges": [
    {
      "from": "measurements",
      "to": "chart",
      "action": "replot",
      "items": [
        "panel A"
      ]
    }
  ]
}

Save an approved baseline separately. Use the same graph on both runs. Changes are detected by file hash and declared edges, not by inferring references. Missing sources also warrant review. No automatic recomputation or edits occur. Use a bounded, explicitly authorized local root.
