# Charts and formulas

A `chart` block draws the table above it. Change a number in the table and the chart follows. Hover a chart to read its values.

## Bars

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

## Lines

| Hour | API | Queue | Store |
|---|---:|---:|---:|
| 08 | 21 | 34 | 12 |
| 10 | 48 | 62 | 19 |
| 12 | 39 | 51 | 17 |
| 14 | 66 | 88 | 25 |
| 16 | 52 | 70 | 22 |
| 18 | 24 | 31 | 13 |

```chart
type: line
x: Hour
y: API, Queue, Store
title: Load in percent
```

Try `type: area`, `bar`, `points` or `pie` in the block above.

## Formulas

They stand in a line, like $\bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i$, or on their own:

$$
L = \lambda W
$$

That is Little's law: the jobs in a queue are the jobs that arrive per second, times the seconds each one stays. And for the share of time that $c$ workers are busy:

$$
\rho = \frac{\lambda}{c \mu}
$$

Next: [[3 Sliders and scripts]]
