#!/usr/bin/env bash
# Measures the numbers on the homepage: makes 1,001 notes (7 MB) in a new folder and runs the app's own benchmark on them, three
# times. Then put the middle times into src/film/speed.ts, and the slowest ones and the memory into src/components/Speed.astro.
set -euo pipefail
cd "$(dirname "$0")/../../bloodsidian"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
export XDG_CONFIG_HOME="$tmp/config" XDG_STATE_HOME="$tmp/state"
mkdir -p "$XDG_CONFIG_HOME" "$XDG_STATE_HOME" "$tmp/notes"/{Projects,Daily,Runbooks,Ideas} "$tmp/parts"
for i in $(seq 60); do tools/make-big-note.sh "$tmp/parts/$(printf %02d "$i").md" $((10 + i % 40)); done
python3 -I - "$tmp" <<'PY'
import glob, sys
tmp = sys.argv[1]
parts = [open(f).read() for f in sorted(glob.glob(f"{tmp}/parts/*.md"))]
for i in range(1000):
    folder = ["Projects", "Daily", "Runbooks", "Ideas"][i // 250]
    text = parts[i % len(parts)].replace("[[Notes]]", f"[[Note {(i * 7 + 3) % 1000 + 1}]]")
    open(f"{tmp}/notes/{folder}/Note {i + 1}.md", "w").write(f"# Note {i + 1}\n\nThis is note number {i + 1}.\n\n{text}")
PY
tools/make-big-note.sh "$tmp/notes/Long note.md" 2000
tools/bench.sh "$tmp/notes" "" 3
