#!/usr/bin/env bash
# Measures the numbers on the homepage: makes 1,001 notes (7 MB) in a new folder and runs the app's own benchmark on them, three
# times. Then put the middle times into src/film/speed.ts, and the slowest ones into src/components/Speed.astro.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cd "$here/../../bloodsidian"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
export XDG_CONFIG_HOME="$tmp/config" XDG_STATE_HOME="$tmp/state"
mkdir -p "$XDG_CONFIG_HOME" "$XDG_STATE_HOME"
"$here/many-notes.sh" "$tmp"
tools/bench.sh "$tmp/notes" "" 3
