#!/usr/bin/env bash
# Draws the pictures of the documentation that the demo cannot show, such as git and older versions, with the app itself and without a
# window, into public/films/. Needs the built app in ../bloodsidian (or $BLOODSIDIAN), hunspell with English and ImageMagick.
set -euo pipefail
cd "$(dirname "$0")/.."
app=$(cd "${BLOODSIDIAN:-../bloodsidian}" && pwd)
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
export XDG_CONFIG_HOME="$tmp/config" XDG_STATE_HOME="$tmp/state"
notes="$tmp/Engineering"
# The invented notes of the app's README, in a repository of their own.
cp -r "$app/docs/demo-vault" "$notes"
printf '# Notes for the team\n\nThe queue is *fater* now. We measured it on Tuesday and wrote down what we **lerned**.\n' > "$notes/Notes for the team.md"
git -C "$notes" init -q
git -C "$notes" add .
git -C "$notes" -c user.name=Ada -c user.email=ada@example.org -c core.hooksPath=/dev/null commit -qm "Notes of the team"
printf -- '- Ask about the third worker\n' >> "$notes/Ideas.md"
sed -i 's/1,100/1,200/' "$notes/Reports/Weekly throughput.md"
mkdir -p public/films
draw() { # NAME, NOTE, and what to show
    "$app/bin/bloodsidian" "$notes" --edit --size 1000x622 --no-motion --note "$2" --show "$3" --shot "$tmp/$1.png"
    magick "$tmp/$1.png" -resize 880x -quality 88 "public/films/$1.webp"
}
draw versions "Architecture/Job queue.md" versions
draw git "Architecture/Job queue.md" git
draw spelling "Notes for the team.md" spell
ls -l public/films/{versions,git,spelling}.webp
