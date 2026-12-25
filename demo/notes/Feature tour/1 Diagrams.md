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

## Your turn

Click the drawing to put the cursor into its text, then add a line such as `C --> D[Yours]`.

```mermaid
flowchart LR
    A[Idea] --> B[Note]
    B --> C[Picture]
```

Next: [[2 Charts and formulas]]
