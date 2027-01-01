# Queries and bases

Ask all your notes a question. The answer stays up to date, and the file keeps the question. Click an answer to see it.

## A table from properties

```dataview
TABLE status AS "Status", date AS "Date"
FROM "Sample project/Decisions"
SORT date DESC
```

## Tasks that are still open

```dataview
TASK FROM "Sample project/Reports" WHERE !completed
```

## A chart of an answer

A chart draws the table right above it, also when that is an answer.

```dataview
TABLE hours AS "Hours", lost AS "Lost jobs"
FROM #incident
SORT file.name
```

```chart
type: bar
x: File
y: Hours, Lost jobs
title: What the incidents cost
```

Open [[Clock drift]], change `hours`, and come back.

## Obsidian's Bases

This is a view of the file [[Incidents.base]]. Click a heading to sort by it, or a value to change it in its note.

![[Incidents.base#Still open]]

Next: [[9 Canvases and drawings]]
