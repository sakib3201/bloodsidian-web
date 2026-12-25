# Retry policy

A job that fails is tried again by the [[Job queue]]. Each wait is four times as long as the one before.

| Try | Wait in seconds |
|---|---:|
| 1 | 1 |
| 2 | 4 |
| 3 | 16 |

```chart
type: bar
x: Try
y: Wait in seconds
```

## When we give up

After three tries the job stops and a person gets a message. Most of the time a service is down, and trying harder only makes it worse.
