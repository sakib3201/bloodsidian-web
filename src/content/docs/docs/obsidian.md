---
title: Coming from Obsidian
description: What of an Obsidian vault works in Bloodsidian, and what is not there yet.
---

Bloodsidian opens an Obsidian vault in place. You can keep using both: when another program changes a note, the app shows the new text.
Your settings in `.obsidian` are read and never written.

## What works

| In Obsidian | In Bloodsidian |
|---|---|
| Links, aliases, headings, embeds | Work, and follow when you rename or move a note |
| Callouts, footnotes, tags, properties | Work; a click on a property edits it |
| Remarks, `%% like this %%` | Stay in the file, and show only while you edit there |
| Daily and weekly notes | `Ctrl+D` and `Ctrl+Shift+D`, with your folders, names and templates |
| Templater | Dates and the title are filled in, such as `<% tp.date.now("YYYY-MM-DD", 7) %>`. Its programs are not run |
| Tasks plugin | Dates, repeats, the done date and `tasks` blocks, see [Tasks](/docs/tasks/) |
| Kanban plugin | A note as a board, in the same file format |
| Spaced Repetition plugin | [Flashcards](/docs/tasks/#flashcards), with the same signs in the note |
| Dataview | `LIST`, `TABLE`, `TASK` and values within a line, see [Queries](/docs/queries/) |
| Bases | Tables, lists and cards. Values can be changed, see [Bases](/docs/queries/#bases) |
| Canvas, Excalidraw plugin | Open and can be changed, see [Canvases and drawings](/docs/canvases/) |
| `query` blocks | Show what a search finds |

## What is not there

- Obsidian's plugins and themes do not run.
- `dataviewjs`, and functions in JavaScript inside a query, are not run. Maps of a base show as tables.
- There is no sync. A vault in a folder that another program syncs works like any other folder.

If both programs change the same note at once, Bloodsidian shows both versions and asks before it replaces anything.
