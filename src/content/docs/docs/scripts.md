---
title: Script blocks
description: Small JavaScript programs with sliders, charts and drawings inside a note, and every function they can use.
---

A `psycho` block is a small JavaScript program. Move its controls and the result follows. The note does not change.

````md
```psycho
const years = slider("Years", {min: 1, max: 40, value: 10})
const rate = slider("Interest", {min: 0, max: 12, step: 0.5, value: 5, unit: "%"})
const all = [1000]
for (let i = 1; i <= years; i++) all.push(all[i - 1] * (1 + rate / 100))
text("After", years, "years:", all[years].toFixed(0))
chart({type: "area", x: all.map((_, i) => i), y: all, xTitle: "Year"})
```
````

<a class="film" href="/films/script.gif"><img src="/films/script.webp" width="708" height="622" loading="lazy" alt="Moving sliders and choosing a value, and the result follows" /></a>

The script runs from top to bottom, and again after every change of a control. "Save as default" writes the chosen values into the first lines of the block, such
as `//= "Years": 12`.

## Controls

Each needs a name of its own, and returns its value.

| Function | Returns |
|---|---|
| `slider(name, {min, max, step, value, unit})` | a number |
| `number(name, {value, min, max, step, unit})` | a number |
| `choice(name, ["A", "B"], "A")` | one of the texts |
| `toggle(name, true)` | true or false |
| `button(name)` | how often it was clicked |

Make all controls first, not inside an `if` or a loop.

## Results

| Function | Shows |
|---|---|
| `text(...values)` | a paragraph |
| `table([["Name", "Age"], ["Ann", 3]])` | a table; the first row is the head |
| `chart({type, x, y, title, xTitle, yTitle})` | a `bar`, `line`, `area`, `points` or `pie` chart. `y` is a list of numbers, or `{Name: numbers}` for up to 6 rows |
| `shapes({width, height, shapes: [...]})` | a drawing |
| `shapes({width, height, steps: [[...], [...]]})` | a drawing in steps, with buttons to play them |

### Drawings

````md
```psycho
const load = slider("Load", {min: 0, max: 100, value: 40, unit: "%"})
shapes({width: 320, height: 60, shapes: [
  {box: [10, 10, 300, 30], color: "line"},
  {box: [10, 10, 3 * load, 30], fill: load > 80 ? "orange" : "blue"},
]})
```
````

| Shape | Written as |
|---|---|
| Box | `{box: [x, y, w, h], fill, corner}` |
| Line | `{line: [x1, y1, x2, y2]}` |
| Circle | `{circle: [x, y, r]}` |
| Words | `{text: "Hi", at: [x, y], size}` |

Each may have `color`, `width` for its line, and `name`. A shape with the same name in two steps moves from one place to the other. Colours are `text`, `muted`,
`blue`, `orange`, `green`, `yellow`, `pink`, `line`, `panel` and `ground`.

## Limits

A script gets one second and 64 MB. It has no network, files, timers or `import`, and remembers nothing except its controls. `console.log` shows nothing; use
`text`.
