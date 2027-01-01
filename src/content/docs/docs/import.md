---
title: Import notes
description: Bring notes from Notion, Evernote, Joplin, Google Keep, or folders of Markdown and HTML, and save web pages as notes.
---

An Obsidian vault or a folder of Markdown files needs no import: [open it as it is](/docs/first-steps/).

## From another app

Export your notes in the other app first. Then press `Ctrl+P`, choose "Import notes from another app", and give the path of the export.

| From | What to export |
|---|---|
| Notion | a ZIP with "Markdown & CSV" |
| Evernote | `.enex` files |
| Joplin | a `.jex` file |
| Google Keep | a Google Takeout with Keep |
| Others | a folder or ZIP of Markdown or HTML files |

Everything goes into a new folder, and nothing that is there changes. Links between the notes, pictures, files, tags, dates and tasks come along, and a database of Notion becomes properties and a table. A
note says what had to be left out.

Without a window:

```sh
bloodsidian ~/Notes --import ~/Downloads/export.zip
```

## Web pages

`Ctrl+P`, then "Save a web page as a note", takes an address and keeps the article as Markdown in the folder `Clippings`, with its pictures, code, tables and formulas. Menus and advertisements are left
out.

```sh
bloodsidian ~/Notes --save-page https://example.org/article
```

This needs the program `curl`. Pages that only a browser can build are refused. The Flatpak has no internet, so this does not work there.

The other way round, a note can be [saved as a web page](/docs/writing/#save-a-note-as-a-web-page).
