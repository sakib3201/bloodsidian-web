---
status: merged
commit: 4f2a9c1
---

# Lease patch

This change stops the [[Job queue]] from losing jobs. [[Leases]] explains the idea, and here is the code.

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

## How the lease grew

```diff
path: queue/lease.py
=== Step 1: Take a lease
+def lease(job, seconds):
+    return store.take(job, seconds)
=== Step 2: Let it expire
 def lease(job, seconds):
-    return store.take(job, seconds)
+    token = store.take(job, seconds)
+    store.expire(token, seconds)
+    return token
#> Expired leases go back to the queue at the next look.
=== Step 3: Refuse a late answer
 def lease(job, seconds):
     token = store.take(job, seconds)
     store.expire(token, seconds)
+    store.reject_old(job, token)
     return token
#> A worker that comes back too late cannot overwrite the new result.
```

## Before it goes live

- [x] Kill a worker in the middle of a job
- [x] Let two workers ask at the same moment
- [ ] Watch the waiting time for a week
