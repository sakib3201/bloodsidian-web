---
title: Tasks, calendar and boards
description: All tasks of your notes in one list, dates and repeats, a calendar of daily notes, and a note as a board.
---

## Tasks

A task is a list item with a box. A click on the box ticks it.

```md
- [ ] Call the printer 📅 2027-02-03
- [ ] Water the plants 🔁 every week 📅 2027-02-01
- [/] Begun
- [-] Dropped
```

`Ctrl+J` lists the open tasks of all notes, sorted into overdue, today, the next 7 days and later. Type to narrow them down, `Ctrl+Enter` ticks one, and
`Tab` shows those that are done.

### Dates

The signs are those of Obsidian's Tasks plugin:

| Sign | Means | Also |
|---|---|---|
| `📅` | due | `[due:: 2027-01-31]` |
| `⏳` | planned | |
| `🛫` | start | |
| `🔁` | repeats, such as `🔁 every week` | |
| `✅` | the day it was done, written by the app | |

Type `/` behind a space in a task to add one. Days can be words such as `tomorrow`, `friday` or `in 3 days`, in English, Bengali, German, Spanish and French.

When you tick a task that repeats, the next one appears above it.

## Calendar

`Ctrl+Shift+J` shows a month. Days with a note have a dot. A click opens the note of a day or a week, and `Enter` makes one.

## Boards

`Ctrl+Shift+E` shows a note as a board, and again as text. Headings with `##` are columns, and the list items under them are cards:

```md
## To do

- [ ] Write the release notes
- [ ] Test on another computer

## Doing

- [/] Mend the search
```

Pull a card with the mouse, or move it with `Ctrl` and the arrows. `Space` ticks it and `Ctrl+N` adds one. The file stays plain Markdown and works with Obsidian's
Kanban plugin.
