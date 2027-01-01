---
title: Code in notes
description: Code changes with comments and steps, live code from files, and code blocks you can run.
---

## Code changes

A `diff` block holds a patch, as `git show` or `diff -u` print it. A line with `#>` is a comment on the line above it.

````md
```diff
path: lib/draw/flow.blood
view: sides
@@ -10,3 +10,3 @@ fn place
 let gap = 12
-let turned = false
+let turned = wide > room
#> A chart that is too wide is drawn from top to bottom.
 draw(gap, turned)
```
````

The first lines are optional:

| Line | Means |
|---|---|
| `commit:` | where the change comes from |
| `path:` | the file; it decides the colours of the code |
| `view:` | `column` for one column, `sides` for old and new side by side, `one` for one version at a time |

### Steps

A line such as `=== Step 2: a title` begins the next step. Each step is a patch on top of the one before, and the app plays them one after another.

<a class="film" href="/films/code.gif"><img src="/films/code.webp" width="708" height="622" loading="lazy" alt="Playing three steps of a code change" /></a>

`Ctrl+Shift+G` can put a commit from your repository into the note.

## Live code

A `ref` block shows lines of a file in your vault as they are today. Below the empty line stands what you saw when you wrote the note:

````md
```ref
file: scripts/backup.sh
lines: 1-2

#!/bin/sh
rsync -a notes/ backup/
```
````

When the file says something else now, the block shows "Changed since you wrote this" and the difference. "Remember this code" writes today's lines into the
block. Only files in the vault are read.

## Code you can run

`sh`, `python` and `js` blocks have a **Run** button. The first time, and whenever the code is new, the app shows the exact command and folder and asks. Code stops after a
minute, or with **Stop**.

:::caution
This code runs as you, with everything you may do on this computer. Read it before you run it, most of all in notes from somebody else.
:::
