#!/usr/bin/env bash
# Takes the pictures of the real app, off screen, from the made-up notes in notes/. Needs ../bloodsidian to be built.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
export XDG_CONFIG_HOME="$tmp/config" XDG_STATE_HOME="$tmp/state"
mkdir -p "$XDG_CONFIG_HOME" "$XDG_STATE_HOME" "$tmp/Engineering"
cp -r notes/. "$tmp/Engineering"
shot() { ../bloodsidian/bin/bloodsidian "$tmp/Engineering" --note "Architecture/Job queue.md" --shot "$tmp/$1.png" --size "$2" && magick "$tmp/$1.png" -quality 86 "src/assets/$1.webp"; }
shot app-wide 1440x900
shot app-high 780x1000
ls -l src/assets
