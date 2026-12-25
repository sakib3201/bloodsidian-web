# Sliders and scripts

A `psycho` block is a few lines of JavaScript that run inside the note. Moving a control never changes the note. **Save as default** does.

## How much may break?

```psycho
const goal = choice("Promised uptime", ["99%", "99.5%", "99.9%", "99.99%"], "99.9%")
const days = slider("Days", {min: 7, max: 90, value: 30})
const used = slider("Minutes down so far", {min: 0, max: 120, value: 18})
const budget = days * 24 * 60 * (1 - parseFloat(goal) / 100)
const left = budget - used
const share = Math.min(1, used / budget)
shapes({width: 600, height: 70, shapes: [
  {name: "used", box: [4, 8, 592 * share, 34], fill: left < 0 ? "orange" : "blue", color: left < 0 ? "orange" : "blue", corner: 6},
  {name: "all", box: [4, 8, 592, 34], corner: 6},
]})
text(left >= 0 ? left.toFixed(1) + " of " + budget.toFixed(1) + " minutes are left." : "Over the promise by " + (-left).toFixed(1) + " minutes.")
```

## Waiting between tries

```psycho
const tries = slider("Tries", {min: 2, max: 8, value: 5})
const factor = slider("Each wait is longer by", {min: 1, max: 5, step: 0.5, value: 4, unit: "x"})
const rows = [["Try", "Waits (s)", "Total (s)"]]
const names = [], waits = []
let wait = 1, total = 0
for (let i = 1; i <= tries; i++) {
  total += wait
  rows.push([i, Math.round(wait), Math.round(total)])
  names.push(i)
  waits.push(Math.round(total))
  wait *= factor
}
table(rows)
chart({type: "bar", x: names, y: {"Seconds since the first try": waits}, xTitle: "Try"})
```

## A drawing in steps

Press **Play** under it. The script says where things are, and the app moves them.

```psycho
const said = (text) => ({name: "said", text, at: [20, 112], size: 17})
const places = [{name: "queue", box: [20, 30, 120, 56], corner: 8}, {name: "worker", box: [220, 30, 120, 56], corner: 8}, {name: "store", box: [420, 30, 120, 56], corner: 8}]
places.push(...["Queue", "Worker", "Store"].map((text, i) => ({name: text, text, at: [22 + i * 200, 18], size: 14, color: "muted"})))
const job = (x) => ({name: "job", circle: [x, 58, 13], fill: "blue", color: "blue"})
shapes({width: 560, height: 136, steps: [
  [...places, job(80), said("A job waits in the queue")],
  [...places, job(280), said("A worker borrows it for 30 seconds")],
  [...places, job(80), said("The worker dies, so the job goes back")],
  [...places, job(280), said("The next worker takes it")],
  [...places, job(480), said("Done, and nothing was lost")],
]})
```

A script cannot read files or reach the network, and one that never ends is stopped.

Next: [[4 Code changes]]
