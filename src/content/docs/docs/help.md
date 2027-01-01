---
title: Problems and answers
description: What to do when Bloodsidian does not start, a note cannot be changed, a font is missing or an update does not work.
---

## The app does not start

Start it in a terminal to see why:

```sh
~/.local/bin/bloodsidian ~/Notes
```

- **A library is missing:** run the [install line](/docs/install/) again. It names what is missing and how to get it.
- **It cannot draw a window:** check your Vulkan driver with `vulkaninfo`. On Debian and Ubuntu the drivers are in `mesa-vulkan-drivers`, on Fedora too.
- **You changed the look:** start with `--plain-look`.

## `bloodsidian` is not found

`~/.local/bin` is not in your `PATH`. Use the full name, `~/.local/bin/bloodsidian`, or add the folder to your `PATH`.

## I cannot change a note

In a terminal, writing needs `--edit`. From the menu it is on, unless you chose "Open for reading only".

## Letters show as boxes

A font for this script is missing. The app says so; Noto fonts cover nearly everything.

## Pasting a picture does nothing

Install `wl-clipboard`, which has the program `wl-paste`. In the Flatpak this does not work.

## Spell check marks nothing

Choose "Check the spelling" in `Ctrl+P`, and install `hunspell` with a word list for your language, such as `hunspell-en`. The Flatpak brings its own.

## Where things are

| What | Where |
|---|---|
| Look and themes | `~/.config/bloodsidian/` |
| Older versions of notes | `~/.local/state/bloodsidian/backup/` |
| Deleted notes | `.trash/` in your folder of notes |

Removing the app leaves all of these.

## Something else

[Tell us on GitHub](https://github.com/sakib3201/bloodsidian/issues). Say which system you use and what `bloodsidian --version` prints, and please leave out
private text from your notes.
