# Run manifest

Use a JSON plan describing a single run:
```json
{"runId":"trial-1","command":["node","model.js","input.json"],"environment":{"node":"22.0.0","seed":"123"},"files":[{"path":"input.json","role":"input"},{"path":"model.js","role":"code"},{"path":"result.json","role":"output"}]}
```
Roles: input, output, code, config. Paths are explicit portable relative paths within ROOT, using forward slashes; absolute paths, parent traversal, symlinks and case-colliding listed names are rejected. No directory recursion. The command and environment are supplied by the user/agent, never executed, automatically inspected or verified. Do not put tokens, passwords or sensitive parameters in the plan.

```sh
node scripts/reproduce.js capture project-root plan.json > manifest.json
node scripts/reproduce.js verify project-root manifest.json
```
Capture records SHA-256 and byte count, flags missing files and exits 1 for incomplete capture. Verify emits exact-byte status match, changed, missing, or not-in-baseline and exits 1 for deviations; invalid input exits 2. An older manifest cannot establish newer execution. A matching result proves only the listed bytes match, not that they were produced by the listed command. Do not include the manifest itself in its own file list. No file mutation.
