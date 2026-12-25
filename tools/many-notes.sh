#!/usr/bin/env bash
# Makes the 1,001 notes (7 MB) that the homepage's numbers were measured with: tools/many-notes.sh NEW_FOLDER
set -euo pipefail
tmp=$(mkdir -p "$1" && cd "$1" && pwd)
cd "$(dirname "$0")/../../bloodsidian"
mkdir -p "$tmp/notes"/{Projects,Daily,Runbooks,Ideas} "$tmp/parts"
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
