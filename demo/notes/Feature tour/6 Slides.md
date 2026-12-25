# Slides

Press **Step by step** at the top right. The note then appears piece by piece: the arrow keys go on and back, and Escape ends it.

%% step %%

## The problem

A worker took a job and died. Nobody noticed, and the job was gone.

%% step %%

## The idea

Do not take the job. **Borrow** it.

```mermaid
flowchart LR
    Queue[Queue] -->|lends for 30 s| Worker[Worker]
    Worker -->|done| Store[(Store)]
    Worker -.->|dies| Queue
```

%% step %%

## The change

```diff
path: queue/worker.py
=== Step 1: Before
+job = queue.take()
+job.run()
+queue.done(job)
=== Step 2: After
 job = queue.take()
-job.run()
-queue.done(job)
+with lease(job, seconds=30):
+    job.run()
+    queue.done(job)
```

%% step %%

## The result

| Week | Lost jobs |
|---|---:|
| 48 | 9 |
| 49 | 7 |
| 50 | 0 |
| 51 | 0 |

```chart
type: bar
x: Week
y: Lost jobs
```

%% step %%

## Make your own

Put a line with `%% step %%` between two paragraphs. Obsidian hides it, and Bloodsidian stops there.

That was the tour. See it all in daily use in the [[Project overview]].
