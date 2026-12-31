# Diagrams

Write Mermaid, get a drawing. **Play** builds it step by step, **Enlarge** opens it large, and a click on the drawing opens its text.

## A decision

`:::key` fills the box that matters most.

```mermaid
flowchart TD
    alert[Alert: jobs are waiting] --> old{Is the oldest lease expired?}
    old -->|yes| dead[A worker died]
    old -->|no| load{Is the load above 90%?}
    dead --> restart[Restart the worker]:::key
    load -->|yes| add[Add a worker]
    load -->|no| slow[Look for a slow job]
```

## Parts of a whole

```mermaid
pie showData
    title Where a job spends its time
    "Waiting" : 12
    "Running" : 31
    "Saving" : 5
```

## What to do first

```mermaid
quadrantChart
    title Next month
    x-axis Little work --> Much work
    y-axis Small gain --> Large gain
    quadrant-1 Plan it
    quadrant-2 Do it now
    quadrant-3 Maybe later
    quadrant-4 Leave it
    Alert on old leases: [0.2, 0.85]
    Second store: [0.85, 0.7]
    New logo: [0.7, 0.15]
    Tidy the logs: [0.25, 0.3]
```

## Who talks to whom

```mermaid
sequenceDiagram
    participant A as API
    participant Q as Queue
    participant W as Worker
    A->>Q: add a job
    W->>Q: lend me one
    Q-->>W: job 81, for 30 seconds
    W->>W: run it
    W-->>Q: done
```

## What a job goes through

```mermaid
stateDiagram-v2
    [*] --> Waiting
    Waiting --> Running : a worker is free
    Running --> Done
    Running --> Waiting : the lease ends
    Done --> [*]
```

## A plan

```mermaid
gantt
    title The next two weeks
    dateFormat YYYY-MM-DD
    section Queue
    Lease patch          :done, lease, 2026-12-07, 5d
    Watch it             :active, watch, after lease, 5d
    section Workers
    Order a machine      :order, 2026-12-10, 4d
    Third worker is live :milestone, after order, 0d
```

## Names and lines

A `graph` block needs only names and arrows. Agents can write one too.

```graph
title: What needs what
[Queue]
API -> Job queue: adds
Job queue -> Workers: lends
[Storage]
Workers -> Store
Store -> Backup
[People]
On call -- Workers
On call -> Backup: practises
```

## Your turn

Click the drawing to put the cursor into its text, then add a line such as `C --> D[Yours]`.

```mermaid
flowchart LR
    A[Idea] --> B[Note]
    B --> C[Picture]
```

Next: [[2 Charts and formulas]]
