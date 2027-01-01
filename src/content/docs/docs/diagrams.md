---
title: Diagrams, charts and formulas
description: Mermaid diagrams, graphs of names, charts that follow a table, and formulas in TeX.
---

All of these are text in the note. Click a picture to enlarge it, and rest the pointer on a chart to read its numbers.

## Diagrams

````md
```mermaid
flowchart LR
    A[Write] --> B{Clear?}
    B -->|yes| C[Share it]:::key
    B -->|no| A
```
````

<a class="film" href="/films/diagram.gif"><img src="/films/diagram.webp" width="708" height="622" loading="lazy" alt="Play builds a diagram step by step" /></a>

These kinds of Mermaid are drawn: `flowchart`, `graph`, `sequenceDiagram`, `stateDiagram`, `gantt`, `xychart-beta`, `pie` and `quadrantChart`. Others stay as
code, with a line that says why. `:::key` makes a box solid blue.

## Graphs of names

A `graph` block draws names as dots with lines between them. Names in `[ ]` start a group with its own colour, up to 8.

````md
```graph
title: What feeds what
[Soil]
Compost -> Raised beds: feeds
[Plants]
Raised beds -> Beans -- Sweet peas
```
````

`->` is an arrow and `--` a plain line. Words after `:` say what the line means; they show when you rest the pointer on a dot.

## Charts

A `chart` block draws the table just above it. Change a cell and the chart follows.

````md
| Month | Costs | Income |
|---|--:|--:|
| January | 40 | 20 |
| February | 45 | 38 |
| March | 41 | 60 |

```chart
type: line
x: Month
y: Costs, Income
title: The first months
```
````

<a class="film" href="/films/chart.gif"><img src="/films/chart.webp" width="708" height="622" loading="lazy" alt="Changing a number in a table, and the chart follows" /></a>

`type` is `bar`, `line`, `area`, `points` or `pie`. Without `x` and `y`, the first column gives the names and the others the numbers.

## Formulas

`$a^2 + b^2$` stands in a line, and two dollar signs make a formula of its own:

```md
$$
\rho = \frac{\lambda}{c \mu}
$$
```

Prices such as `$5` stay text.
