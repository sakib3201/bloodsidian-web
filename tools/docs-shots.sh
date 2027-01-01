#!/usr/bin/env bash
# Draws the pictures that the demo cannot show, such as git and older versions, with the app itself and without a window, into public/films/:
# those of the documentation, and as home-* those of the quiet sections of the homepage. Needs the built app in ../bloodsidian (or
# $BLOODSIDIAN), hunspell with English and ImageMagick.
set -euo pipefail
cd "$(dirname "$0")/.."
app=$(cd "${BLOODSIDIAN:-../bloodsidian}" && pwd)
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
export XDG_CONFIG_HOME="$tmp/config" XDG_STATE_HOME="$tmp/state"
notes="$tmp/Engineering"
# The invented notes of the app's README, in a repository of their own.
cp -rL "$app/docs/demo-vault" "$notes"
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

# The rest comes from the demo's sample project, with a few notes that have today's dates.
notes="$tmp/Sample project"
cp -r "demo/notes/Sample project" "$notes"
day() { date -d "$1" +%F; }
cat > "$notes/This week.md" <<END
# This week

- [ ] Answer the question 📅 $(day yesterday)
- [ ] Look at the waiting time 🔁 every day 📅 $(day today)
- [ ] Practise the backup 🔁 every month 📅 $(day '4 days')
- [ ] Order a third machine 📅 $(day '12 days')
END
cat > "$notes/Words of the queue.md" <<'END'
---
tags: [flashcards]
---

# Words of the queue

What is a lease?::A job that is borrowed, not taken

What happens when a worker dies?::Its lease ends, and the job goes back to the queue

Which promise does the queue make?::Every job runs at least once
END
cat > "$notes/How a lease works.md" <<'END'
# How a lease works

Every worker keeps the lease for 30 seconds.
Then it must be done, or ask for more time.

A worker that dies loses the lease, and the next one takes over.
END
cat > "$notes/What went wrong.md" <<'END'
# What went wrong

```dataview
TABLE WITHOUT ID file.link AS "Incident", lost AS "Lost jobs", status AS "Status"
FROM #incident
SORT lost DESC
```
END
event() { printf 'BEGIN:VEVENT\r\nUID:%s@example.org\r\nDTSTART:%sT%s00\r\nDTEND:%sT%s00\r\nSUMMARY:%s\r\nEND:VEVENT\r\n' "$1" "$2" "$3" "$2" "$4" "$5"; }
{
    printf 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Example//EN\r\n'
    event 1 "$(date +%Y%m%d)" 0930 1000 "Talk about the queue"
    event 2 "$(date +%Y%m%d)" 1400 1500 "Try the restore together"
    event 3 "$(date -d '3 days' +%Y%m%d)" 1100 1200 "Release"
    printf 'END:VCALENDAR\r\n'
} > "$notes/Team.ics"
draw settings "Architecture/Leases.md" settings
draw events "This week.md" calendar
draw flashcards "Words of the queue.md" answer
draw canvas-change "Big picture.canvas" canvas
draw drawing "Lease sketch.excalidraw" pen

part() { # NAME, NOTE, what to show, the size of the window, the part of it, and the words that the cursor stands before
    "$app/bin/bloodsidian" "$notes" --edit --size "$4" --no-motion --note "$2" ${3:+--show "$3"} ${6:+--at "$6"} --shot "$tmp/$1.png"
    magick "$tmp/$1.png" -crop "$5" +repage -quality 88 "public/films/home-$1.webp"
}
part conflict "How a lease works.md" conflict 620x560 620x476+0+84 "Then it"
part conflict-high "How a lease works.md" conflict 400x600 400x516+0+84 "Then it"
part agent "How a lease works.md" agent 620x340 620x296+0+44
part agent-high "How a lease works.md" agent 400x440 400x396+0+44
part may "How a lease works.md" settings 640x760 560x112+40+537
part may-high "How a lease works.md" settings 400x1000 356x138+22+651
# One shape for the grid: what is inside the box of each, without the app around it.
part tasks "This week.md" tasks 440x400 384x311+25+35
part calendar "This week.md" calendar 440x640 390x316+25+54
part board "Team board.md" board 400x340 400x324+0+4
part flashcards "Words of the queue.md" answer 440x400 408x274+16+51
magick public/films/home-flashcards.webp -gravity north -background '#1a1a1e' -extent 408x331 -quality 88 public/films/home-flashcards.webp
part query "What went wrong.md" "" 430x440 400x339+15+79
magick public/films/home-query.webp -gravity center -background '#0f0f11' -extent 418x339 -quality 88 public/films/home-query.webp
part drawing "Lease sketch.excalidraw" "" 400x370 390x316+5+50
ls -l public/films/{versions,git,spelling,settings,events,flashcards,canvas-change,drawing,home-*}.webp
