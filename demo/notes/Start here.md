# Start here

This page is one plain Markdown note, and everything on it works. Scroll down and try it. Your changes stay in this browser, and **Reset** at the top undoes them all.

## Move a slider

Jobs arrive faster than two workers can finish them. Add workers until the queue stays empty.

```psycho
const workers = slider("Workers", {min: 1, max: 8, value: 2})
const rate = slider("New jobs per minute", {min: 20, max: 160, step: 5, value: 70})
const each = 20
const grows = Math.max(0, rate - workers * each)
const load = Math.min(1, rate / (workers * each))
const drawn = []
const dots = Math.min(60, Math.round(grows * 0.6))
for (let i = 0; i < dots; i++) drawn.push({name: "job" + i, circle: [250 - (i % 15) * 16, 24 + Math.floor(i / 15) * 22, 6], fill: "orange", color: "orange"})
if (dots === 0) drawn.push({name: "empty", text: "Nobody waits", at: [100, 56], size: 17, color: "green"})
for (let i = 0; i < workers; i++) {
  const x = 300 + (i % 4) * 84, y = 8 + Math.floor(i / 4) * 52
  drawn.push({name: "load" + i, box: [x, y, 72 * load, 40], fill: "blue", color: "blue", corner: 6})
  drawn.push({name: "worker" + i, box: [x, y, 72, 40], corner: 6})
}
shapes({width: 640, height: 112, shapes: drawn})
const minutes = [0, 5, 10, 15, 20, 25, 30]
chart({type: "area", x: minutes, y: {"Waiting jobs": minutes.map((m) => m * grows)}, xTitle: "Minutes"})
```

## Press Play

This diagram is eight lines of text. **Play** builds it step by step.

```mermaid
flowchart LR
    API[API] --> Queue[Queue]:::key
    Queue --> A[Worker A]
    Queue --> B[Worker B]
    A --> Store[(Store)]
    B --> Store
    Store --> Hook[Webhooks]
```

## Change a number

Click a number in the table and type another one. The chart follows.

| Day | Before | After |
|---|---:|---:|
| Mon | 42 | 12 |
| Tue | 51 | 11 |
| Wed | 47 | 14 |
| Thu | 63 | 12 |
| Fri | 58 | 10 |

```chart
type: line
x: Day
y: Before, After
title: Seconds a job waits
```

## Read a change as a story

A code change with the reason between its lines. Play the steps to watch the code change.

```diff
path: queue/worker.py
=== Step 1: The first version
+job = queue.take()
+job.run()
+queue.done(job)
#> If the worker dies while it runs, the job is lost.
=== Step 2: Borrow the job instead
 job = queue.take()
-job.run()
-queue.done(job)
+with lease(job, seconds=30):
+    job.run()
+    queue.done(job)
#> A worker that dies gives the job back when its lease ends.
```

## Write

Click any line and type, also in the diagrams above. It is all Markdown underneath: **bold**, ==marked==, `code`, and formulas such as $\rho = \frac{\lambda}{c \mu}$.

- [x] Open the demo
- [ ] Tick this box

> [!tip]- Click here for the keys worth knowing
> - `Ctrl+O` opens a note by name
> - `Ctrl+P` finds every command
> - `Ctrl+J` lists the open tasks of all notes
> - `Ctrl+Shift+F` searches every note
> - `Ctrl+G` shows how the notes connect
> - `F2` renames this note, and every link follows
> - `Escape` closes whatever is open

## Where to go next

**The feature tour** has one short note for each thing the app can do:

- [[1 Diagrams]]: flowcharts, shares and priorities from text
- [[2 Charts and formulas]]: tables that draw themselves
- [[3 Sliders and scripts]]: small programs inside a note
- [[4 Code changes]]: patches with their reasons
- [[5 Links, tasks and properties]]: how notes hold together
- [[6 Slides]]: a note that unfolds piece by piece
- [[7 Tasks, days and boards]]: dates, a calendar and cards to pull
- [[8 Queries and bases]]: questions that your notes answer
- [[9 Canvases and drawings]]: Obsidian's canvases and Excalidraw
- [[Every language]]: any script, also from right to left
- [[Writing with ease]]: what makes typing quick

**The sample project** shows it all in daily use: a small team's notes about a job queue. Begin with the [[Project overview]].

> [!note] Only in the Linux app
> Git, running code, working with agents, spell check and older versions of notes need your computer, so this page leaves them out.
