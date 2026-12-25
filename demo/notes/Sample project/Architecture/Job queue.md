# Job queue

Every job runs at least once. Workers may stop at any time, so each job must be safe to repeat. See [[Retry policy]] and [[Why Postgres]].

```mermaid
flowchart LR
    API[API] --> Queue[Queue]
    Queue --> A[Worker A]
    Queue --> B[Worker B]
    A --> Store[(Store)]
    B --> Store
    Store --> Hook[Webhooks]
```

## Never lose a job

```diff
path: queue/worker.py
@@ -12,5 +12,7 @@ def run(job)
 job = queue.take()
-job.run()
-queue.done(job)
+with lease(job, seconds=30):
+    job.run()
+    queue.done(job)
#> A worker that dies gives the job back when its lease ends.
 metrics.count("jobs.done")
```

## Waiting time

| Day | Before | After |
|---|---|---|
| Mon | 42 | 12 |
| Tue | 51 | 11 |
| Wed | 47 | 14 |
| Thu | 63 | 12 |
| Fri | 58 | 10 |

```chart
type: line
x: Day
y: Before, After
```

Leases went live after Friday's numbers. The waits got shorter because lost jobs no longer had to be found by hand. The whole change is in [[Lease patch]].

## See also

- [[Workers]] take the jobs, and [[Leases]] keep them safe
- [[Queue is stuck]] when nothing moves
- [[Why at least once]], and not exactly once
