---
title: Themes and look
description: Choose a theme, make your own, follow the desktop's light and dark, and change colours, sizes and layout.
---

## Choose a theme

Press `Ctrl+P` and type "Choose a theme". There are Daylight, Warm paper, Soft dark, High contrast and Blood besides the app's own. Each is shown while you go through the
list. `Enter` keeps it, and `Escape` brings the old look back.

<a class="film" href="/films/themes.gif"><img src="/films/themes.webp" width="880" height="547" loading="lazy" alt="Going through the themes, each shown at once, and keeping Warm paper" /></a>

With "Match the system's light or dark mode" the app has one theme for each, and changes with the desktop. Choosing a theme then changes the one you see. This needs a desktop with
the usual portal, such as KDE Plasma or GNOME.

You can try the themes [in the demo](/demo/?note=Make%20it%20yours). Following the desktop and themes of your own are only in the Linux app.

## Change single things

Language, text size, line spacing and the sidebar are in the [settings](/docs/settings/). Everything else about the look is in `~/.config/bloodsidian/look.json`, and a change applies as soon as the file is saved:

```json
{
  "color.heading": "#ffb38a",
  "size.body": 18,
  "layout.sidebar_width": 230,
  "layout.sidebar_side": "right"
}
```

| Names that begin with | Change |
|---|---|
| `color.` | colours of the app, of code and of charts, such as `color.text`, `color.link`, `color.chart1` |
| `size.` and `line.` | sizes of letters and heights of lines, such as `size.body`, `size.code`, `line.body` |
| `space.` | empty space and round corners, such as `space.block`, `space.corner` |
| `layout.` | the sidebar, the language, spell check and hidden buttons |
| `motion.time` | how long movements take, in seconds |

[All settings with their limits](https://github.com/sakib3201/bloodsidian/blob/main/lib/theme/settings.blood) are in the source code.

A look that cannot be read, such as grey letters on a grey ground, is refused, and the last good one stays.

## Make a theme

"Save appearance as a theme" in `Ctrl+P` makes a file from what you see. Themes are files such as `~/.config/bloodsidian/themes/Dusk.json`, with the same names as above for
colours, sizes and space. "Open the themes folder" is where you copy one to a friend, or put theirs.

Your own sizes and layout stay on top of any theme. Colours you changed go when you choose a theme, and `Ctrl+Alt+Z` brings them back.

## Go back

| Key | What it does |
|---|---|
| `Ctrl+Shift+L` | Lists the changes of the look |
| `Ctrl+Alt+Z` | Takes the last one back |
| `Ctrl+Alt+0` | Brings the default look back |

`bloodsidian --plain-look` starts without your look file.
