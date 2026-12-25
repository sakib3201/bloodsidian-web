---
status: draft
tags: [report, planning]
---

# Capacity planner

Move a slider to see whether the workers keep up with [[Weekly throughput]].
Capacity is workers times jobs per worker per day.

```psycho
//= "Workers": 4
const workers = slider("Workers", {min: 1, max: 8, value: 4})
const rate = slider("Jobs per worker", {min: 100, max: 400, step: 25, value: 250})
const days = ["Mon", "Tue", "Wed", "Thu", "Fri"]
const demand = [980, 1040, 1010, 1120, 1190]
const capacity = days.map(() => workers * rate)
text("Capacity:", capacity[0].toLocaleString(), "jobs a day")
chart({type: "line", x: days, y: {"Demand": demand, "Capacity": capacity}, xTitle: "Day"})
```
