---
title: Weekly throughput
status: review
due: 2026-12-18
tags: [report, queue]
---

# Weekly throughput

> [!note] Capacity
> Two workers handle about 1,100 jobs a day. Above that, the [[Job queue|queue]] grows.

Jobs per second stay under $120 / 60 = 2$ during the day. The load factor is

$$
\rho = \frac{\lambda}{c \mu}
$$

## Measured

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

- [x] Measure Friday
- [ ] Retry the slow jobs
