---
title: Queries and bases
description: Dataview queries and Obsidian's Bases that answer from all your notes, and charts from their results.
---

## Dataview

A `dataview` block shows its answer. Put the cursor in it to see the question again.

````md
```dataview
TABLE status, due
FROM #report
WHERE status != "done"
SORT due
```
````

<a class="film" href="/films/query.gif"><img src="/films/query.webp" width="708" height="622" loading="lazy" alt="A click on the answer shows the question, and a click beside it the answer" /></a>

`LIST`, `TABLE` and `TASK` work, with `FROM`, `WHERE`, `SORT`, `GROUP BY`, `FLATTEN` and `LIMIT`.

### A chart from a query

A `chart` block right below draws the table of the answer:

````md
```dataview
TABLE pages AS "Pages"
FROM #book
```

```chart
type: bar
x: File
y: Pages
```
````

## Bases

A `.base` file opens from the tree, `![[Books.base#Still open]]` shows one of its views in a note, and a `base` block holds one:

````md
```base
filters: file.inFolder("Books")
views:
  - type: table
    order: [file.name, pages]
```
````

Views show as tables and lists, one below the other. They can be looked at, not changed.

## What does not work yet

`CALENDAR`, `file.ctime` and other parts that are missing are named in the note, in place of the answer. Not read at all: `dataviewjs`, queries inside a line,
and `tasks` blocks. Cards and maps show as tables.
