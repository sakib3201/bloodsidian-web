# Workers

Two of them, on two machines. Each takes a job from the [[Job queue]], runs it and writes the result to the [[Store]].

```mermaid
flowchart LR
    take[Take a job] --> run[Run it]:::key
    run --> ok{Did it work?}
    ok -->|yes| save[(Save the result)]
    ok -->|no| again[Retry policy]
    save --> take
```

One worker finishes about 550 jobs a day. When both are busy more than 90% of the time, add a third. The [[Capacity planner]] shows when that happens.
