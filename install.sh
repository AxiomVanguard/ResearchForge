#!/bin/sh
set -eu
src=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/skills
dest=${1:-"${CODEX_HOME:-$HOME/.codex}/skills"}
names='research-context research-filter evidence-trace research-check research-review research-revision'
for name in $names; do
  [ -f "$src/$name/SKILL.md" ] || { echo "Missing source: $name" >&2; exit 1; }
  [ ! -e "$dest/$name" ] && [ ! -L "$dest/$name" ] || { echo "Refusing to overwrite $name" >&2; exit 1; }
done
mkdir -p "$dest"
for name in $names; do
  cp -R "$src/$name" "$dest/$name"
  echo "Installed $name"
done
