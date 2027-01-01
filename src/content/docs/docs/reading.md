---
title: Read and find
description: Tabs, two sides, quick open, search, backlinks, bookmarks, the graph, PDFs, and showing a note step by step.
---

## Move between notes

- **Tabs:** `Ctrl+Tab` goes to the next, `Ctrl+W`, its × or the middle mouse button closes one, `Ctrl+Shift+T` brings a closed one back, and `Ctrl+1` to `Ctrl+9` go to one by its number.
- **Back and forward:** `Alt+Left` and `Alt+Right`.
- **Two sides:** `Ctrl+Shift+\` opens a second note beside the first. `Alt+1` and `Alt+2` go to the left and right one.
- **Sections:** `Ctrl+Shift+O` shows the outline, with the headings of the note.
- **Bookmarks:** `Ctrl+Shift+K` puts the note above the tree.
- Rest the pointer on a link to read the note behind it.

The app remembers where you stopped reading.

**Sort** above the file list orders notes by name or by when they were changed. Right click a folder, then "Change icon or colour", to give it an icon, an emoji or a
colour. Both are kept outside of your folder of notes.

## Find a note

`Ctrl+O` opens a note by part of its name. A note is also found by the `aliases` in its properties. `Ctrl+T` lists all tags.

## Search the text

`Ctrl+Shift+F` searches all notes and opens the result at the line.

<a class="film" href="/films/find.gif"><img src="/films/find.webp" width="880" height="547" loading="lazy" alt="Typing lease into the search, going through the results and opening one" /></a>

| You type | It finds |
|---|---|
| `queue retry` | notes with both words |
| `"retry policy"` | the words exactly like this, together |
| `path:projects queue` | only in folders or names with `projects` |
| `tag:report queue` | only in notes with the tag `report` |
| `queue -retry` | notes with `queue` but without `retry` |
| `file:plan` | only names with `plan` |

`Ctrl+Enter` keeps a search, and `Tab` in the empty box shows those you kept. When nothing is found, `Enter` makes a note with that name.
`Ctrl+F` finds words in the open note.

A `query` block shows what a search finds inside a note, as in Obsidian:

````md
```query
tag:report queue
```
````

## See what is connected

- `Ctrl+Shift+B` shows which notes link to this one, and which only name it.
- `Ctrl+G` opens the graph of all notes. Drag to move, zoom with the wheel, and click a note to open it. `Tab` shows only what is around the
  current note.

<a class="film" href="/films/graph.gif"><img src="/films/graph.webp" width="880" height="547" loading="lazy" alt="The graph of all notes, then only the notes around one" /></a>

[See the graph in the demo](/demo/?show=graph)

## Read in peace

- The small arrow beside a heading or list item closes the part under it, like `Ctrl+.`. The file does not change.
- `F11` shows only the note.
- `F5` shows the note step by step, for presenting it. The arrow keys go on and back.
- `Ctrl+Shift+M` turns all movement off.

<a class="film" href="/films/slides.gif"><img src="/films/slides.webp" width="708" height="622" loading="lazy" alt="A note that appears step by step" /></a>

## PDFs

A PDF opens in a tab, also beside a note. `[[Book.pdf#page=3]]` leads to a page, and `![[Book.pdf#page=3]]` shows it in a note. `Ctrl+P`, then "Copy link to this page",
makes such a link.

This needs the package `poppler-utils`, which most Linux desktops have. PDFs can only be looked at: their words cannot be searched or copied yet. The Flatpak cannot show them.

## KDE search

On KDE, `Alt+Space` and the start menu also find notes by name, in the folder that was open last. This works after the install script, the archive or the RPM,
not with the Flatpak.
