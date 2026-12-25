# Leases

A worker borrows a job for 30 seconds. See [[Job queue]] and [[Workers]].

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

## Why 30 seconds

The slowest job takes 11 seconds. A lease must be longer than that, and short enough that nobody notices a lost worker.

- **Too short:** two workers run the same job
- **Too long:** a lost job waits for nothing

A long job can ask for more time with `lease.renew()`. How we got here: [[Lease patch]].
