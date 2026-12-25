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
