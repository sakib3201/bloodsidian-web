---
title: Tasks, calendar, boards and flashcards
description: All tasks of your notes in one list, dates and reminders, a calendar with your events, a note as a board, and flashcards.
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

### Reminders

"Task reminders" in `Ctrl+P` or in the [settings](/docs/settings/) shows a message of your desktop on the day of a task, or at a time:

```md
- [ ] Call the printer ⏰ 2027-02-03 14:30
- [ ] Call the printer (@2027-02-03 14:30)
```

This is off at first, and works only while the app runs.

### Tasks in a note

A `tasks` block lists tasks inside a note, see [Queries](/docs/queries/#tasks-blocks).

## Calendar

`Ctrl+Shift+J` shows a month. Days with a note have a dot. A click opens the note of a day or a week, and `Enter` makes one.

<a class="film" href="/films/calendar.gif"><img src="/films/calendar.webp" width="880" height="547" loading="lazy" alt="A month in the calendar, with dots at the days that have a note" /></a>

### Events

Put a calendar file (`.ics`) anywhere in your folder of notes. Days with an event have a short line, the events of the chosen day stand under the month, and those of a daily note stand
beside it in the outline. Repeated events and time zones count. The file is only read.

<p class="shot"><img src="/films/events.webp" width="880" height="547" loading="lazy" alt="A month in the calendar, with two events of the chosen day under it" /></p>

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

## Flashcards

Give a note the tag `#flashcards`, write questions and answers in it, and press `Ctrl+Alt+J` to be asked:

```md
What is a lease?::A job that is borrowed, not taken
Bonjour:::Hello

What happens when a worker dies?
?
Its lease ends, and the job goes back to the queue.

The queue promises that every job runs ==at least once==.
```

| You write | You are asked |
|---|---|
| `Question::Answer` | the question |
| `One:::Other` | both ways |
| a line with only `?` | what stands above it, with a long answer below |
| `==marked words==` | the sentence with a gap |

`Space` shows the answer. `1`, `2` and `3` say whether it was hard, good or easy, and that decides when the card comes next.

<p class="shot"><img src="/films/flashcards.webp" width="880" height="547" loading="lazy" alt="A flashcard with its answer, and the buttons Hard, Good and Easy" /></p>

When a card comes next is written in the note, in the way of Obsidian's Spaced Repetition plugin, so you can use both in turns.
