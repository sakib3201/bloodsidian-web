# Code changes

Paste a patch into a `diff` block. A line that starts with `#>` becomes a comment, right under the code it explains.

## Side by side

The buttons on the block switch between one column, two sides and one version at a time.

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

## Step by step

Three small changes are easier to follow than one large one. Play them.

```diff
path: queue/retry.py
=== Step 1: Try again at once
+def retry(job):
+    queue.put(job)
#> Simple, but a broken service gets hit again and again.
=== Step 2: Wait a little longer each time
 def retry(job):
-    queue.put(job)
+    wait = 4 ** job.tries
+    queue.put(job, after=wait)
#> 1, 4 and then 16 seconds.
=== Step 3: Know when to stop
 def retry(job):
+    if job.tries == 3:
+        return ask_a_person(job)
     wait = 4 ** job.tries
     queue.put(job, after=wait)
```

## Plain code

```python
def ask_a_person(job):
    """The last resort, and often the fastest."""
    alert(f"Job {job.id} failed {job.tries} times", to="on-call")
```

On Linux you can also run a block like this, and point at lines of a real file that stay up to date.

Next: [[5 Links, tasks and properties]]
