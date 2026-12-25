# Lease patch

A worker borrows a job for 30 seconds. See [[Job queue]] and [[Leases]]. This is the change, why each line is there, and how it rolls out.

```diff
commit: 4f2a9c1
path: queue/worker.py
view: sides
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

## Rollout in steps

```diff
path: queue/lease.py
=== Step 1: Take a lease
+def lease(job, seconds):
+    return store.take(job, seconds)
+    store.done(job)
=== Step 2: Let the lease expire
 def lease(job, seconds):
-    return store.take(job, seconds)
-    store.done(job)
+    token = store.take(job, seconds)
+    store.expire(token, seconds)
+    return token
#> Expired leases go back to the queue on the next poll.
```
