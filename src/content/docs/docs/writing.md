---
title: Write
description: Writing in place, links and tables, older versions, renaming and tidying a vault, git, and saving a note as a web page.
---

Click into a note and type, or press `Ctrl+E`. `Escape` stops writing. The block with the cursor shows its Markdown, and the rest stays formatted.
Every change touches only the place you edit, so the rest of the file stays exactly as it was.

<a class="film" href="/films/write.gif"><img src="/films/write.webp" width="708" height="622" loading="lazy" alt="Typing a heading and bold words, and inserting a table with a slash" /></a>

## While you type

- `[[` offers the names of notes.
- `/` at the start of a line lists what can be inserted.
- `Ctrl+B` and `Ctrl+I` make text bold and italic.
- `Tab` goes to the next cell of a table, and adds a row after the last one. In a list it moves the item in.
- `Ctrl+V` pastes a picture too. On your computer this needs the program `wl-paste`, from the package `wl-clipboard`.
- `Ctrl+H` finds and replaces in this note.
- `Ctrl+Shift+U` counts the words.

## Saving and going back

The app saves after a short pause, or at once with `Ctrl+S`. Every version it replaces is kept in `~/.local/state/bloodsidian/backup/`.

- `Ctrl+Shift+Y` shows the older versions of a note and what changed since each. `Enter` goes back to one, and `Ctrl+Z` takes that back.
- The newest 40 versions stay, then one of every hour for a month, then one of every day, up to 300.
- A deleted note goes to `.trash/` in your folder. `Tab` in the same panel lists deleted notes, and `Enter` puts one back.

<p class="shot"><img src="/films/versions.webp" width="880" height="547" loading="lazy" alt="The older versions of a note, with what changed since yesterday" /></p>

If another program changed the same note, the app shows both versions and asks.

## Notes, folders and links

`Ctrl+N` makes a note and `F2` renames or moves it. Right click in the tree for more, or pull a note onto another folder. All links follow, and `Ctrl+Z`
takes it back.

These are in `Ctrl+P`:

| Command | What it does |
|---|---|
| Replace in all notes | Also `Ctrl+Shift+H`. First shows how many places change |
| Rename a tag everywhere | The same for a tag |
| Rename a property everywhere | The same for a property |
| Merge this note into another | Links then go to the other note |
| Move the chosen text to a new note | The chosen text gets a note of its own |
| Pictures no note shows, and notes no note links to | Lists them. Nothing is thrown away before you say so |

## Properties

The properties at the top of a note, such as `tags`, `status` or `due`, open with a click. Click one to change its value, or choose "Add a property". Only that value changes in the file;
comments, order and quotation marks stay. `Ctrl+Shift+P` shows or hides them.

## Daily notes and templates

`Ctrl+D` opens the note of today and `Ctrl+Shift+D` the one of this week. Folders, names and templates come from your Obsidian settings. Templates
fill in `{{date}}` and `{{title}}`.

## Languages and spelling

Notes can be in any script, also mixed in one line, and Arabic and Hebrew run from right to left. The fonts come from your computer; Noto fonts cover nearly
everything. The app itself speaks English and Bengali: `Ctrl+P`, then "Use the app in Bengali".

<a class="film" href="/films/bengali.gif"><img src="/films/bengali.webp" width="880" height="547" loading="lazy" alt="The app changes from English to Bengali" /></a>

Spell check is off at first. Choose "Check the spelling" in `Ctrl+P`. It uses the word lists of `hunspell`, such as `hunspell-en` and `hunspell-bn`, several
at once if you like. `F7` or a right click offers other words, or keeps yours.

<p class="shot"><img src="/films/spelling.webp" width="880" height="547" loading="lazy" alt="Other words for a word that is spelled wrong" /></p>

## Git

`Ctrl+Shift+G` lists what changed in the folder's git repository. Tick files to commit them, or put a commit into the note. It never pushes.

<p class="shot"><img src="/films/git.webp" width="880" height="547" loading="lazy" alt="The git panel with two changed files, one of them ticked, and a message" /></p>

## Save a note as a web page

`Ctrl+P`, then "Save this note as a web page", writes one file with pictures, diagrams and formulas inside. It has no scripts and loads nothing. From a
terminal:

```sh
bloodsidian ~/Notes --note "Name.md" --web-page out.html
```
