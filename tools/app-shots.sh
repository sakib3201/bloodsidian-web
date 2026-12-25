#!/usr/bin/env bash
# Takes the pictures of the real app, off screen, from the made-up notes in notes/. Needs ../bloodsidian to be built.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
export XDG_CONFIG_HOME="$tmp/config" XDG_STATE_HOME="$tmp/state"
mkdir -p "$XDG_CONFIG_HOME" "$XDG_STATE_HOME" "$tmp/Engineering"
cp -r notes/. "$tmp/Engineering"
# Everything the page would have to work out for each frame is in the picture already: a thin frame, and a fade into the
# colour of the page (--ground), dark where the name stands before it.
shot() {
	../bloodsidian/bin/bloodsidian "$tmp/Engineering" --note "Architecture/Job queue.md" --shot "$tmp/$1.png" --size "$2"
	local w=${2%x*} h=${2#*x}
	magick "$tmp/$1.png" -fill none -stroke '#4a67b8' -strokewidth 2 -draw "roundrectangle 1,1 $((w - 2)),$((h - 2)) 12,12" "$tmp/framed.png"
	magick -size "$2" xc:black -fill white -draw "roundrectangle 0,0 $((w - 1)),$((h - 1)) 12,12" "$tmp/corners.png"
	magick \( -size "${w}x$((h * 22 / 100))" xc:'gray(66%)' \) \( -size "${w}x$((h * 42 / 100))" gradient:'gray(66%)-black' \) -append -background black -extent "$2" "$tmp/corners.png" -compose multiply -composite "$tmp/light.png"
	magick -size "$2" xc:'#0f0f11' "$tmp/framed.png" "$tmp/light.png" -composite -quality 88 "src/assets/$1.webp"
	# The same with red in place of blue, for before the blood turns.
	magick "src/assets/$1.webp" -color-matrix "0 0 0.9 1.3 0 -0.45 1.3 0 -0.45" -quality 88 "src/assets/$1-red.webp"
}
shot app-wide 1440x900
shot app-high 780x1000
# For the scene of the diagram: the note alone, without any fade. Where the diagram is in them stands in src/film/diagram.ts.
note() {
	../bloodsidian/bin/bloodsidian "$tmp/Engineering" --note "Architecture/$note.md" --shot "$tmp/note.png" --size "$2" "${@:4}"
	magick "$tmp/note.png" -crop "$3" +repage -quality 88 "src/assets/$1.webp"
}
note="Job queue"
note note-wide 1200x430 1200x430+0+0
note note-high 780x1000 548x770+232+0
# The code change alone, and the graph of all notes. Their places stand in src/film/{code,veins}.ts.
note=Leases
note code-wide 1200x500 1200x500+0+0
note code-high 780x560 548x560+232+0
note="Job queue"
note graph-wide 1200x620 1200x620+0+0 --show graph
note graph-high 548x640 548x640+0+0 --show graph
ls -l src/assets
