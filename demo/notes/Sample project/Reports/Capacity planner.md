---
status: draft
tags: [report, planning]
---

# Capacity planner

Do we need another worker? Move the sliders and see on which days the [[Workers]] fall behind. The jobs are from [[Weekly throughput]].

```psycho
const workers = slider("Workers", {min: 1, max: 6, value: 2})
const rate = slider("Jobs per worker and day", {min: 300, max: 900, step: 25, value: 550})
const growth = slider("Growth", {min: 0, max: 100, step: 5, value: 0, unit: "%"})
const days = ["Mon", "Tue", "Wed", "Thu", "Fri"]
const jobs = [980, 1040, 1010, 1120, 1190].map((n) => Math.round(n * (1 + growth / 100)))
const room = workers * rate
const late = days.filter((_, i) => jobs[i] > room)
text(late.length ? "Too many jobs on: " + late.join(", ") : "Every day fits, with room for " + (room - Math.max(...jobs)) + " more jobs on the busiest.")
chart({type: "line", x: days, y: {"Jobs": jobs, "Room": days.map(() => room)}, xTitle: "Day"})
```

**Our plan:** a third worker when the growth passes 10%.
