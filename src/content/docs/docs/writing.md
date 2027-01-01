---
title: Write
description: Writing in place, links and tables, a quick note, older versions, renaming and tidying a vault, git, and saving a note as a web page.
---

Click into a note and type, or press `Ctrl+E`. `Escape` stops writing. Only the Markdown signs at the cursor show, and the rest stays formatted.
In the [settings](/docs/settings/) you can see all signs of the paragraph instead. Every change touches only the place you edit, so the rest of the file stays exactly as it was.

<a class="film" href="/films/write.gif"><img src="/films/write.webp" width="708" height="622" loading="lazy" alt="Typing a heading and bold words, and inserting a table with a slash" /></a>

## While you type

- `[[` offers the names of notes, `[[Note#` their headings and named blocks, and `#` your tags.
- `/` at the start of a line lists what can be inserted.
- `Ctrl+B` and `Ctrl+I` make text bold and italic, and `Ctrl+K` makes a link. Chosen words also get a small bar for this.
- Paste a web address over chosen words to make a link of them. `Ctrl+Shift+V` pastes only the text.
- `Alt+Up` and `Alt+Down` move a line, a list item with all below it, or a whole section when the cursor is in its heading.
- `Tab` goes to the next cell of a table, and adds a row after the last one. In a list it moves the item in.
- "Table" above a table adds, moves, sorts and removes columns and rows.
- `Ctrl+V` pastes a picture too, and files that you copied in your file manager. Each is copied beside your pictures and linked. This needs the package `wl-clipboard`.
- `Ctrl+H` finds and replaces in this note.
- `Ctrl+Shift+U` counts the words of the note, or those you chose.
- "Tidy up this note" in `Ctrl+P` lists blanks at the end of lines, double empty lines, mixed list signs and wrong numbers, and puts them right.

## Saving and going back

The app saves after a short pause, or at once with `Ctrl+S`. Every version it replaces is kept in `~/.local/state/bloodsidian/backup/`.

- `Ctrl+Shift+Y` shows the older versions of a note and what changed since each. `Enter` goes back to one, and `Ctrl+Z` takes that back.
- The newest 40 versions stay, then one of every hour for a month, then one of every day, up to 300.
- A deleted note goes to `.trash/` in your folder. `Tab` in the same panel lists deleted notes, and `Enter` puts one back.

<p class="shot"><img src="/films/versions.webp" width="880" height="547" loading="lazy" alt="The older versions of a note, with what changed since yesterday" /></p>

If another program changed the same note, the app shows both versions and asks. A version that the app has not seen is never replaced: keep yours, take the other one, or keep
both. The one you do not choose is backed up.

## Notes, folders and links

`Ctrl+N` makes a note and `F2` renames or moves it. Right click in the file list for more, such as a copy of a note or a link to it, or pull a note onto another folder. All links follow, and `Ctrl+Z`
takes it back. After deleting a note, `Undo` puts it back.

These are in `Ctrl+P`:

| Command | What it does |
|---|---|
| Replace in all notes | Also `Ctrl+Shift+H`. First shows how many places change |
| Rename a tag everywhere | The same for a tag |
| Rename a property everywhere | The same for a property |
| Merge this note into another | Links then go to the other note |
| Move selection to a new note | The chosen text gets a note of its own |
| Find unused pictures and unlinked notes | Lists them. Nothing is thrown away before you say so |

## Properties

The properties at the top of a note, such as `tags`, `status` or `due`, open with a click. Click one to change its value, or choose "Add a property". Only that value changes in the file;
comments, order and quotation marks stay. `Ctrl+Shift+P` shows or hides them.

## Daily notes and templates

`Ctrl+D` opens the note of today and `Ctrl+Shift+D` the one of this week. Folders, names and templates come from your Obsidian settings. Templates
fill in `{{date}}` and `{{title}}`.

## A quick note

`Ctrl+Shift+A` adds a line to today's note while another note stays open. Begin with `[]` for a task.

`bloodsidian --quick-note` opens a small window for one line, also when the app is not open. The line goes to today's note of the folder you used last. Give this command a key in the
settings of your desktop. In KDE, the app's entry offers "Quick note" for that.

## Languages and spelling

Notes can be in any script, also mixed in one line, and Arabic and Hebrew run from right to left. The fonts come from your computer; Noto fonts cover nearly
everything. Chinese, Japanese and Korean can be typed with an input method on Wayland, but not on X11 yet.

The app itself speaks [eight languages](/docs/settings/#languages).

### Spelling

Spell check is off at first. Choose "Spell check" in `Ctrl+P`. It uses the word lists of `hunspell`, such as `hunspell-en` and `hunspell-bn`, several
at once if you like. `F7` or a right click offers other words, or keeps yours.

<p class="shot"><img src="/films/spelling.webp" width="880" height="547" loading="lazy" alt="Other words for a word that is spelled wrong" /></p>

## Git

`Ctrl+Shift+G` lists what changed in the folder's git repository. Tick files to commit them, or put a commit into the note. Fetch, Pull and Push are there when the
branch has another place. Nothing is pushed until you choose Push, and never by force. When both places changed the same lines, your files stay as they were.

<p class="shot"><img src="/films/git.webp" width="880" height="547" loading="lazy" alt="The git panel with two changed files, one of them ticked, and a message" /></p>

## Save a note as a web page

`Ctrl+P`, then "Export as a web page", writes one file with pictures, diagrams and formulas inside. It has no scripts and loads nothing. From a
terminal:

```sh
bloodsidian ~/Notes --note "Name.md" --web-page out.html
```
