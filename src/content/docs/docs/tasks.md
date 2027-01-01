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

<a class="film" href="/films/tasks.gif"><img src="/films/tasks.webp" width="880" height="547" loading="lazy" alt="Ticking a task that repeats, then ticking one in the list of all tasks" /></a>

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

<a class="film" href="/films/calendar.gif"><img src="/films/calendar.webp" width="880" height="547" loading="lazy" alt="A month in the calendar, with dots at the days that have a note" /></a>

## Boards

`Ctrl+Shift+E` shows a note as a board, and again as text. Headings with `##` are columns, and the list items under them are cards:

```md
## To do

- [ ] Write the release notes
- [ ] Test on another computer

## Doing

- [/] Mend the search
```

<a class="film" href="/films/board.gif"><img src="/films/board.webp" width="880" height="547" loading="lazy" alt="Pulling cards of a board into other columns" /></a>

Pull a card with the mouse, or move it with `Ctrl` and the arrows. `Space` ticks it and `Ctrl+N` adds one. The file stays plain Markdown and works with Obsidian's
Kanban plugin.
