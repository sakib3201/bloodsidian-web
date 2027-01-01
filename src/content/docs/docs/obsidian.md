---
title: Coming from Obsidian
description: What of an Obsidian vault works in Bloodsidian, what can only be looked at, and what is not there yet.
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
| Tasks plugin | Dates, repeats and the done date, see [Tasks](/docs/tasks/) |
| Kanban plugin | A note as a board, in the same file format |
| Dataview | `LIST`, `TABLE` and `TASK`, see [Queries](/docs/queries/) |

## What can be looked at, not changed

- **Canvases** (`.canvas`) and **Excalidraw drawings**. Drag to move, zoom with the wheel, press `0` to see all. When you rename a note, the
  canvases that show it get the new name. `![[Map.canvas]]` shows one inside a note.
- **Bases** (`.base`): their views show as tables and lists. Cards and maps show as tables.

<a class="film" href="/films/canvas.gif"><img src="/films/canvas.webp" width="880" height="547" loading="lazy" alt="Zooming into a canvas, moving it, and showing all of it again" /></a>

## What is not there

- Obsidian's plugins and themes do not run.
- `dataviewjs`, Dataview queries inside a line, and `tasks` blocks are not read.
- There is no sync. A vault in a folder that another program syncs works like any other folder.

If both programs change the same note at once, Bloodsidian shows both versions and asks before it replaces anything.
