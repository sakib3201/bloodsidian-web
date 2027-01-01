---
title: First steps
description: Open a folder of notes, find your way around, write, and go back when something went wrong.
---

## Open your notes

Start Bloodsidian from the menu. The first time it asks for a folder; later it opens the one that was open last. Any folder of
Markdown files will do, also an Obsidian vault. `Ctrl+Alt+O` opens another one.

From a terminal:

```sh
bloodsidian ~/Notes          # only reads
bloodsidian ~/Notes --edit   # you can also write
```

:::note[Reading and writing]
From the menu, notes open for writing. To only read, right click the menu entry and choose "Open for reading only". In a terminal it is
the other way round: without `--edit` the app cannot change a note.
:::

## Look around

- Click a note in the sidebar, or press `Ctrl+O` and type part of its name.
- `Ctrl+click` opens a note in a new tab.
- `Ctrl+Shift+F` searches the text of all notes.
- `Ctrl+P` runs any command by a few letters of its name, with those you used last on top. When you do not know a key, start there.
- The buttons below the file list make a note, and open the commands and the [settings](/docs/settings/).

## Write

Click into a note and type. Only the Markdown signs at the cursor show, and the rest stays formatted. Saving happens by itself after a
short pause; a dot on the tab means that something is not saved yet.

## When something went wrong

- `Ctrl+Z` takes back the last change, also a rename or what an agent wrote.
- `Ctrl+Shift+Y` shows older versions of the note, and `Enter` goes back to one.
- `Tab` in the same panel lists deleted notes, and `Enter` puts one back.

[All shortcuts](/docs/shortcuts/)
