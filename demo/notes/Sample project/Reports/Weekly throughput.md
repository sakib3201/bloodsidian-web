---
status: review
due: 2026-12-18
tags: [report, queue]
---

# Weekly throughput

> [!note] In short
> A good week. Friday was above the 1,100 jobs that two workers can finish in a day, so the [[Job queue|queue]] grew in the evening.

| Day | Jobs | Failures |
|---|---:|---:|
| Mon | 980 | 4 |
| Tue | 1040 | 3 |
| Wed | 1010 | 6 |
| Thu | 1120 | 2 |
| Fri | 1190 | 5 |

```chart
type: bar
x: Day
y: Jobs
title: Jobs per day
```

Twenty failures in 5,340 jobs is a rate of $\frac{20}{5340} \approx 0.4\%$. All but one worked on a later try.

- [x] Measure Friday
- [ ] Decide about a third worker with the [[Capacity planner]]
