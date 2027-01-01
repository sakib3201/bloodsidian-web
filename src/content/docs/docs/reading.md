---
title: Read and find
description: Tabs, two sides, quick open, search, backlinks, bookmarks, the graph, and showing a note step by step.
---

## Move between notes

- **Tabs:** `Ctrl+Tab` goes to the next, `Ctrl+W` closes one, `Ctrl+Shift+T` brings a closed one back, and `Ctrl+1` to `Ctrl+9` go to one by its number.
- **Back and forward:** `Alt+Left` and `Alt+Right`.
- **Two sides:** `Ctrl+Shift+\` opens a second note beside the first. `Alt+1` and `Alt+2` go to the left and right one.
- **Sections:** `Ctrl+Shift+O` lists the headings of the note.
- **Bookmarks:** `Ctrl+Shift+K` puts the note above the tree.
- Rest the pointer on a link to read the note behind it.

The app remembers where you stopped reading.

## Find a note

`Ctrl+O` opens a note by part of its name. A note is also found by the `aliases` in its properties. `Ctrl+T` lists all tags.

## Search the text

`Ctrl+Shift+F` searches all notes and opens the result at the line.

| You type | It finds |
|---|---|
| `queue retry` | notes with both words |
| `"retry policy"` | the words exactly like this, together |
| `path:projects queue` | only in folders or names with `projects` |
| `tag:report queue` | only in notes with the tag `report` |

`Ctrl+F` finds words in the open note.

## See what is connected

- `Ctrl+Shift+B` shows which notes link to this one, and which only name it.
- `Ctrl+G` opens the graph of all notes. Drag to move, zoom with the wheel, and click a note to open it. `Tab` shows only what is around the
  current note.

[See the graph in the demo](/demo/?show=graph)

## Read in peace

- The small arrow beside a heading or list item closes the part under it, like `Ctrl+.`. The file does not change.
- `F11` shows only the note.
- `F5` shows the note step by step, for presenting it. The arrow keys go on and back.
- `Ctrl+Shift+M` turns all movement off.

## KDE search

On KDE, `Alt+Space` and the start menu also find notes by name, in the folder that was open last. This works after the install script, the archive or the RPM,
not with the Flatpak.
