---
title: Queries and bases
description: Dataview queries, Tasks blocks and Obsidian's Bases that answer from all your notes, and charts from their results.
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

`LIST`, `TABLE` and `TASK` work, with `FROM`, `WHERE`, `SORT`, `GROUP BY`, `FLATTEN` and `LIMIT`. Click a box in the answer of a `TASK` query to tick the
task in its own note.

A value within a line, such as `` `= this.rating` ``, is shown in place of the code. Put the cursor there to see the code again.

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

## Tasks blocks

A `tasks` block answers the questions of Obsidian's Tasks plugin. Its filters work with `AND`, `OR` and `NOT`, and `sort by`, `group by` and `limit` do too:

````md
```tasks
not done
due before tomorrow
sort by due
```
````

Click a box in the answer to tick the task in its own note.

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

Views show as tables, lists and cards, one below the other. Click a heading to sort by it, up and then down; the base itself stays as it was. Click a value to change it in its note,
and `Ctrl+Z` takes that back. What a base works out itself cannot be changed.

## What does not work yet

`CALENDAR`, `file.ctime` and other parts that are missing are named in the note, in place of the answer. Not run at all: `dataviewjs`, and functions in
JavaScript. Maps show as tables.
