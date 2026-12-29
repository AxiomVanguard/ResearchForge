#!/bin/sh
set -eu
src=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/skills
dest=${1:-"${CODEX_HOME:-$HOME/.codex}/skills"}
all='research-context research-filter evidence-trace research-check research-review research-revision research-literature research-data research-analysis research-reproduce research-mode research-design research-write'
if [ "$#" -gt 0 ]; then shift; fi
if [ "$#" -eq 0 ]; then set -- $all; fi
seen=' '
for name do
  case " $all " in *" $name "*) ;; *) echo "Unknown skill: $name" >&2; exit 1;; esac
  case "$seen" in *" $name "*) echo "Duplicate skill: $name" >&2; exit 1;; esac
  seen="$seen$name "
  [ -f "$src/$name/SKILL.md" ] || { echo "Missing source: $name" >&2; exit 1; }
  if [ "$name" = research-check ]; then
    for helper in compare audit scope records; do
      [ -f "$src/$name/scripts/$helper.js" ] || { echo "Missing research-check helper: $helper" >&2; exit 1; }
    done
  fi
  if [ "$name" = research-mode ]; then [ -f "$src/$name/scripts/doctor.js" ] && [ -f "$src/$name/scripts/doctor-scope.js" ] || exit 1; fi
  if [ "$name" = research-check ]; then [ -f "$src/$name/scripts/extract.py" ] || exit 1; fi
  if [ "$name" = research-revision ]; then [ -f "$src/$name/scripts/doc-snapshot.py" ] || exit 1; fi
  [ ! -e "$dest/$name" ] && [ ! -L "$dest/$name" ] || { echo "Refusing to overwrite $name" >&2; exit 1; }
done
mkdir -p "$dest"
for name do
  cp -R "$src/$name" "$dest/$name"
  echo "Installed $name"
done
