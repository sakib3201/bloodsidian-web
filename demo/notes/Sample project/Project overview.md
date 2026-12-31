---
status: active
team: three people
tags: [project]
---

# Project overview

These are the made-up notes of a small team that runs a job queue. They show how diagrams, reports, decisions and daily notes work together.

```mermaid
flowchart LR
    API[API] --> Queue[Job queue]:::key
    Queue --> Workers[Workers]
    Workers --> Store[(Store)]
    Workers --> Hooks[Webhooks]
```

## If you open only three

1. [[Job queue]]: the heart of the system, with a diagram, a code change and a chart
2. [[Capacity planner]]: sliders that answer "do we need another worker?"
3. [[Queue is stuck]]: what to do at three in the morning

## Everything else

- **How it works:** [[API]], [[Workers]], [[Leases]], [[Retry policy]], [[Store]], [[Webhooks]]
- **Why it is so:** [[Why at least once]], [[Why Postgres]]
- **When something happens:** [[Queue is stuck]], [[Restore a backup]], [[Deploy]]
- **How it is going:** [[Weekly throughput]], [[Lease patch]], [[Team board]], [[Big picture.canvas]]
- **What went wrong:** [[Clock drift]], [[Full disk]], [[Lost weekend jobs]]
- **Day by day:** [[2026-12-14]], [[2026-12-15]], [[2026-12-16]]
